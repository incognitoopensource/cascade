/**
 * Click-through verification for Cascade Phase 1.
 * Uses Playwright core (bundled with the locally installed REA CLI) against
 * the running dev server on http://127.0.0.1:3000.
 *
 * Run: NODE_PATH=/opt/homebrew/lib/node_modules/rea-agents/node_modules node scripts/verify-ui.mjs
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("/opt/homebrew/lib/node_modules/rea-agents/node_modules/playwright-core");
import fs from "node:fs";
import { createHmac } from "node:crypto";
import path from "node:path";

const EXEC =
  "/Users/wamik/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const BASE = "http://127.0.0.1:3000";
const outDir = path.join(import.meta.dirname, "..", "evidence", "phase1");
fs.mkdirSync(outDir, { recursive: true });

let failures = 0;
function check(label, condition, detail = "") {
  console.log(`${condition ? "PASS" : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!condition) failures += 1;
}

async function signIn(page, email) {
  await page.goto(`${BASE}/login`, { waitUntil: "load" });
  await page.waitForTimeout(3500);
  await page.fill("#email", email);
  await page.waitForTimeout(1500);
  await page.click('button:has-text("Continue")');
  await page.waitForSelector("#password", { timeout: 10000 });
  await page.fill("#password", "demo1234");
  await Promise.all([
    page.waitForURL("**/dashboard", { timeout: 15000 }),
    page.click('button:has-text("Sign in")'),
  ]);
  await page.waitForSelector("h1", { timeout: 15000 });
}

const browser = await chromium.launch({ executablePath: EXEC, headless: true });

try {
  // ---------- Admin ----------
  const admin = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await admin.newPage();

  // 1. Wrong password is rejected
  await page.goto(`${BASE}/login`, { waitUntil: "load" });
  await page.waitForTimeout(3500);
  await page.fill("#email", "ada@cascade.dev");
  await page.waitForTimeout(1200);
  await page.click('button:has-text("Continue")');
  await page.waitForSelector("#password");
  await page.fill("#password", "wrongpass");
  await page.click('button:has-text("Sign in")');
  await page.waitForTimeout(1500);
  check(
    "wrong password shows an error and stays on /login",
    page.url().includes("/login") && (await page.locator('[role="alert"]').count()) > 0,
  );

  // 2. Real sign-in
  await signIn(page, "ada@cascade.dev");
  check("admin lands on dashboard", page.url().endsWith("/dashboard"));
  check(
    "dashboard greets the user",
    (await page.locator("h1").innerText()).includes("Welcome back, Ada"),
  );
  await page.screenshot({ path: path.join(outDir, "verify-dashboard.png"), fullPage: false });

  // 3. Team page + membership list
  await page.click('a:has-text("Platform")');
  await page.waitForURL("**/dashboard/teams/platform");
  await page.waitForSelector("h1");
  check(
    "team page lists members",
    (await page.locator("text=Miguel Santos").count()) > 0,
  );
  check(
    "admin sees invite controls",
    (await page.locator('text=Invite a teammate').count()) > 0,
  );
  await page.screenshot({ path: path.join(outDir, "verify-team-admin.png") });

  // 4. Invite flow
  await page.fill("#invite-email", `newhire-${Date.now()}@cascade.dev`);
  await page.click('button:has-text("Invite")');
  await page.waitForSelector("text=Invite created", { timeout: 10000 });
  const inviteLink = await page.locator('input[readonly]').first().inputValue();
  check("invite link generated", inviteLink.includes("/invites/"));

  // 4b. Incident feed
  await page.click('a:has-text("Incidents")');
  await page.waitForURL("**/dashboard/incidents", { timeout: 15000 });
  await page.waitForSelector("h1");
  check("incidents page renders", (await page.locator("h1").innerText()).includes("Incidents"));
  check(
    "seeded incidents are listed",
    (await page.locator("text=Public API latency above 2s at the edge").count()) > 0,
  );
  await page.screenshot({ path: path.join(outDir, "verify-incidents.png"), fullPage: false });

  // severity filter narrows the feed
  await page.selectOption("#filter-severity", "SEV1");
  await page.click('button:has-text("Apply")');
  await page.waitForURL(/severity=SEV1/);
  await page.waitForSelector("h1");
  check(
    "severity filter shows only SEV-1",
    (await page.locator("text=Public API latency above 2s at the edge").count()) > 0 &&
      (await page.locator("text=CDN cache hit-ratio drop").count()) === 0,
  );

  // search
  await page.goto(`${BASE}/dashboard/incidents?q=ledger`, { waitUntil: "load" });
  await page.waitForSelector("h1");
  check(
    "search matches description/title",
    (await page.locator("text=Ledger reconciliation mismatch").count()) > 0,
  );

  // create an incident
  await page.goto(`${BASE}/dashboard/incidents`, { waitUntil: "load" });
  await page.click('button:has-text("New incident")');
  await page.waitForSelector("dialog[open]");
  const uniqueTitle = `Verify UI incident ${Date.now()}`;
  await page.fill("#incident-title", uniqueTitle);
  await page.click('button:has-text("Declare incident")');
  await page.waitForSelector("text=Incident declared and added to the feed.", { timeout: 15000 });
  check(
    "created incident appears in feed",
    (await page.locator(`text=${uniqueTitle}`).count()) > 0,
  );

  // 4b2. Incident lifecycle
  await page.click(`a:has-text("${uniqueTitle}")`);
  await page.waitForURL(/dashboard\/incidents\/[a-z0-9]+/);
  await page.waitForSelector("h1");
  check("incident detail shows timeline", (await page.locator("text=Timeline").count()) > 0);
  check(
    "detail shows acknowledge/resolve actions",
    (await page.locator('button:has-text("Acknowledge")').count()) > 0 &&
      (await page.locator('button:has-text("Resolve")').count()) > 0,
  );

  await page.click('button:has-text("Acknowledge")');
  await page.waitForSelector("text=Incident acknowledged.", { timeout: 15000 });
  check("acknowledge succeeds", (await page.locator("text=Acknowledged").count()) > 0);

  await page.click('button:has-text("Resolve")');
  await page.waitForSelector("text=Incident resolved.", { timeout: 15000 });
  check("resolve succeeds and shows resolution time", (await page.locator("text=Resolved in").count()) > 0);

  await page.click('button:has-text("Reopen")');
  await page.waitForSelector("text=Incident reopened.", { timeout: 15000 });
  check("reopen returns incident to triggered", (await page.locator("text=Triggered").count()) > 0);

  await page.fill("#note-message", "Verify note: dashboards look stable.");
  await page.click('button:has-text("Add note")');
  await page.waitForSelector("text=Note added.", { timeout: 15000 });
  check(
    "note appears in the timeline",
    (await page.locator("text=Verify note: dashboards look stable.").count()) > 0,
  );
  await page.screenshot({ path: path.join(outDir, "verify-incident-detail.png") });

  // 4c. On-call
  await page.click('a:has-text("On-call")');
  await page.waitForURL("**/dashboard/on-call", { timeout: 15000 });
  await page.waitForSelector("h1");
  check("on-call page lists seeded schedule", (await page.locator("text=Platform on-call").count()) > 0);
  check("on-call page shows who is on call now", (await page.locator("text=On call now").count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-oncall.png") });

  await page.click('a:has-text("Platform on-call")');
  await page.waitForURL(/dashboard\/on-call\/[a-z0-9]+/);
  await page.waitForSelector("h1");
  check("schedule detail shows rotation", (await page.locator("text=Next 4 weeks").count()) > 0);
  check("schedule detail lists 3 members", (await page.locator("ol >> li").count()) === 3);
  check("override dialog is available", (await page.locator('button:has-text("Schedule an override")').count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-schedule.png") });

  // 4d. Escalation policies
  await page.click('a:has-text("Escalation policies")');
  await page.waitForURL("**/dashboard/escalations", { timeout: 15000 });
  await page.waitForSelector("h1");
  check("escalations page lists policy", (await page.locator("text=Platform escalation").count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-escalations.png") });

  await page.click('a:has-text("Platform escalation")');
  await page.waitForURL(/dashboard\/escalations\/[a-z0-9]+/);
  await page.waitForSelector("h1");
  check(
    "policy shows three levels",
    (await page.locator("li:has-text(\"On-call schedule\")").count()) >= 1 &&
      (await page.locator("text=Miguel Santos").count()) > 0 &&
      (await page.locator("text=Ada Okafor").count()) > 0,
  );
  check("policy shows escalation preview", (await page.locator("text=Escalation preview").count()) > 0);
  check("policy exposes add-level builder", (await page.locator('button:has-text("Add level")').count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-escalation-detail.png") });

  // 4e. Notifications
  await page.click('a:has-text("Notifications")');
  await page.waitForURL("**/dashboard/notifications", { timeout: 15000 });
  await page.waitForSelector("h1");
  check("notifications inbox renders", (await page.locator("text=Your inbox").count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-notifications.png") });

  await page.click('button:has-text("Send test")');
  await page.waitForSelector("dialog[open]");
  const testSubject = `Verify test ${Date.now()}`;
  await page.fill("#test-subject", testSubject);
  await page.fill("#test-body", "Testing the local pipeline.");
  await page.click('dialog button:has-text("Send test")');
  await page.waitForSelector("text=Test notification created and delivered", { timeout: 15000 });
  check(
    "test notification appears in inbox",
    (await page.locator(`text=${testSubject}`).count()) > 0,
  );

  await page.click('a:has-text("Preferences")');
  await page.waitForURL("**/dashboard/notifications/preferences");
  await page.waitForSelector("h1");
  check(
    "preference center lists four channels",
    (await page.locator("li").filter({ hasText: "Enabled" }).count()) === 4,
  );

  // 4g. Services
  await page.click('a:has-text("Services")');
  await page.waitForURL("**/dashboard/services", { timeout: 15000 });
  await page.waitForSelector("h1");
  check("services page lists seeded service", (await page.locator("text=Public API").count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-services.png") });

  await page.click('button:has-text("New service")');
  await page.waitForSelector("dialog[open]");
  const svcName = `Verify Service ${Date.now()}`;
  await page.fill("#service-name", svcName);
  await page.click('dialog button:has-text("Create service")');
  await page.waitForSelector("text=Service created.", { timeout: 15000 });
  check(
    "created service appears",
    (await page.locator(`text=${svcName}`).count()) > 0,
  );
  await page.screenshot({ path: path.join(outDir, "verify-service-create.png") });

  // 4f. Integrations
  await page.click('a:has-text("Integrations")');
  await page.waitForURL("**/dashboard/integrations", { timeout: 15000 });
  await page.waitForSelector("h1");
  check("integrations page lists seeded hook", (await page.locator("text=Monitoring webhook").count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-integrations.png") });

  await page.click('a:has-text("Monitoring webhook")');
  await page.waitForURL(/dashboard\/integrations\/[a-z0-9]+/);
  await page.waitForSelector("h1");
  const integrationId = page.url().split("/").pop();
  check("integration shows its signed endpoint", (await page.locator("text=Webhook endpoint").count()) > 0);

  // Real HTTP delivery with an HMAC signature (seed secret is known to the demo)
  const httpBody = JSON.stringify({ title: "Verify HTTP alert", severity: "warning" });
  const httpSig = createHmac("sha256", "cascade-demo-secret-monitoring").update(httpBody).digest("hex");
  const httpResponse = await fetch(`${BASE}/api/integrations/${integrationId}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-cascade-signature": `v1=${httpSig}` },
    body: httpBody,
  });
  check("signed webhook returns 202", httpResponse.status === 202, `got ${httpResponse.status}`);

  const badResponse = await fetch(`${BASE}/api/integrations/${integrationId}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-cascade-signature": "v1=deadbeef" },
    body: httpBody,
  });
  check("bad signature is rejected with 401", badResponse.status === 401, `got ${badResponse.status}`);

  // In-UI signed test alert
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("h1");
  check(
    "event log shows accepted delivery",
    (await page.locator("text=Verify HTTP alert").count()) > 0,
  );
  await page.click('button:has-text("Send signed alert")');
  await page.waitForSelector("text=Signed alert accepted", { timeout: 15000 });
  check("UI test alert maps to an incident", (await page.locator("text=Mapped to incident").count()) > 0);
  await page.screenshot({ path: path.join(outDir, "verify-integration-detail.png") });

  // 5. Sign out
  await page.click('button:has-text("Sign out")');
  await page.waitForURL("**/login", { timeout: 10000 });
  check("sign out returns to /login", page.url().includes("/login"));

  // ---------- Viewer ----------
  const viewerCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const viewer = await viewerCtx.newPage();
  await signIn(viewer, "priya@cascade.dev");
  check("viewer can sign in", viewer.url().endsWith("/dashboard"));
  await viewer.goto(`${BASE}/dashboard/teams/platform`, { waitUntil: "load" });
  await viewer.waitForSelector("h1");
  check(
    "viewer sees read-only notice",
    (await viewer.locator("text=Viewer").count()) > 0 &&
      (await viewer.locator("text=Member management controls are visible to admins only").count()) > 0,
  );
  check(
    "viewer has no invite form",
    (await viewer.locator("#invite-email").count()) === 0,
  );
  check(
    "viewer has no role selects",
    (await viewer.locator('select[name="role"]').count()) === 0,
  );
  await viewer.screenshot({ path: path.join(outDir, "verify-team-viewer.png") });

  // ---------- Guards ----------
  // viewer cannot declare incidents
  await viewer.goto(`${BASE}/dashboard/incidents`, { waitUntil: "load" });
  await viewer.waitForSelector("h1");
  check(
    "viewer has no New incident button",
    (await viewer.locator('button:has-text("New incident")').count()) === 0,
  );

  // viewer cannot edit schedules
  await viewer.goto(`${BASE}/dashboard/on-call`, { waitUntil: "load" });
  await viewer.waitForSelector("h1");
  check(
    "viewer has no New schedule button",
    (await viewer.locator('button:has-text("New schedule")').count()) === 0,
  );

  // viewer cannot edit policies
  await viewer.goto(`${BASE}/dashboard/escalations`, { waitUntil: "load" });
  await viewer.waitForSelector("h1");
  check(
    "viewer has no New policy button",
    (await viewer.locator('button:has-text("New policy")').count()) === 0,
  );

  // viewer sees a read-only incident
  await viewer.goto(`${BASE}/dashboard/incidents`, { waitUntil: "load" });
  await viewer.waitForSelector("h1");
  await viewer.click('a:has-text("Public API latency above 2s at the edge")');
  await viewer.waitForURL(/dashboard\/incidents\/[a-z0-9]+/);
  await viewer.waitForSelector("h1");
  check(
    "viewer incident detail has no acknowledge button",
    (await viewer.locator('button:has-text("Acknowledge")').count()) === 0,
  );
  check(
    "viewer sees read-only incident notice",
    (await viewer.locator("text=this incident is read-only").count()) > 0,
  );

  // viewer cannot create integrations
  await viewer.goto(`${BASE}/dashboard/integrations`, { waitUntil: "load" });
  await viewer.waitForSelector("h1");
  check(
    "viewer has no New integration button",
    (await viewer.locator('button:has-text("New integration")').count()) === 0,
  );

  const anon = await browser.newContext();
  const anonPage = await anon.newPage();
  await anonPage.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  check("anonymous /dashboard redirects to /login", anonPage.url().includes("/login"));

  // public status page (no auth)
  await anonPage.goto(`${BASE}/status`, { waitUntil: "load" });
  await anonPage.waitForSelector("h1");
  check("public status page loads without auth", (await anonPage.locator("h1").innerText()) === "System status");
  check("status page lists services", (await anonPage.locator("text=Public API").count()) > 0);
  check("status page shows uptime", (await anonPage.locator("text=%").count()) > 0);
  const statusEmail = `verify-status-${Date.now()}@cascade.dev`;
  await anonPage.fill("#status-email", statusEmail);
  await anonPage.click('button:has-text("Subscribe to updates")');
  await anonPage.waitForSelector(`text=Subscribed ${statusEmail}`, { timeout: 15000 });
  check("status subscription works anonymously", true);
  await anonPage.screenshot({ path: path.join(outDir, "verify-status.png") });
} finally {
  await browser.close();
}

console.log(failures === 0 ? "\nALL CLICK-THROUGH CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
