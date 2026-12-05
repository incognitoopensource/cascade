/**
 * End-to-end scenario for Cascade: "Checkout outage".
 *
 * Exercises the full incident-response story against a running dev server:
 *   machine alert (signed webhook) -> incident -> acknowledge -> note -> resolve
 *   -> reopen -> on-call/escalation config -> public status page -> viewer RBAC
 *   -> resolve again -> history
 *
 * It also records the known PagerDuty parity gaps that the current build has:
 * no alert dedup, no automatic paging, and no incident -> escalation-policy link.
 *
 * Run:
 *   npm run dev            # in another terminal (http://127.0.0.1:3000)
 *   node scripts/e2e-scenario.mjs
 *
 * Optional env:
 *   BASE_URL, PLAYWRIGHT_CORE, CHROME_EXEC, E2E_OUT
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { createHmac } from "node:crypto";

// --- load .env before Prisma reads DATABASE_URL -----------------------------
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^["']|["']$/g, "").trim();
  }
}

const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_CORE || "/opt/homebrew/lib/node_modules/rea-agents/node_modules/playwright-core",
);
const { PrismaClient } = require("@prisma/client");

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const CHROME =
  process.env.CHROME_EXEC ||
  "/Users/wamik/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const outDir = process.env.E2E_OUT || path.join(process.cwd(), "evidence", "e2e");
fs.mkdirSync(outDir, { recursive: true });

const db = new PrismaClient();
const runId = new Date().toISOString().replace(/[:.]/g, "-");
const token = `e2e-${Date.now()}`;
const title = `Checkout latency spike ${token}`;
const results = [];

function record(kind, label, condition, detail = "") {
  const status = condition ? (kind === "GAP" ? "GAP (expected)" : "PASS") : kind === "GAP" ? "PARITY (gap closed?)" : "FAIL";
  results.push({ kind, label, ok: condition, detail, status });
  const icon = condition ? (kind === "GAP" ? "GAP" : "PASS") : kind === "GAP" ? "DONE" : "FAIL";
  console.log(`${icon.padEnd(4)} ${label}${detail ? ` — ${detail}` : ""}`);
}

function parity(label, condition, detail = "") {
  record("PARITY", label, condition, detail);
}

function gap(label, condition, detail = "") {
  record("GAP", label, condition, detail);
}

async function signIn(page, email, password = "demo1234") {
  await page.goto(`${BASE}/login`, { waitUntil: "load" });
  await page.waitForTimeout(1200);
  await page.fill("#email", email);
  await page.click('button:has-text("Continue")');
  await page.waitForSelector("#password", { timeout: 10000 });
  await page.fill("#password", password);
  await Promise.all([
    page.waitForURL("**/dashboard", { timeout: 20000 }),
    page.click('button:has-text("Sign in")'),
  ]);
  await page.waitForSelector("h1", { timeout: 15000 });
}

async function postSigned(url, secret, body) {
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-cascade-signature": `v1=${signature}` },
    body,
  });
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
});

let integration;
let incident;
let adminPage;

try {
  // ---------------------------------------------------------------- Act 0: setup
  integration = await db.integration.findFirst({
    where: { name: "Monitoring webhook" },
    include: { team: true },
  });
  if (!integration) throw new Error("Seed integration 'Monitoring webhook' not found. Run npm run db:seed.");
  const platformTeam = integration.team;
  console.log(`\nScenario: ${title}`);
  console.log(`Target:   ${BASE}`);
  console.log(`Team:     ${platformTeam.name} (${platformTeam.slug})`);
  console.log(`Hook:     ${integration.name} (${integration.id})\n`);

  // ---------------------------------------------------------------- Act 1: ingest
  console.log("--- Act 1: a monitoring alert arrives (signed webhook) ---");
  const alertBody = JSON.stringify({
    title,
    description: "p99 checkout latency is 4.2s for 5 minutes",
    severity: "critical",
  });
  const endpoint = `${BASE}/api/integrations/${integration.id}`;

  const okResponse = await postSigned(endpoint, integration.secret, alertBody);
  parity("signed webhook is accepted (202)", okResponse.status === 202, `HTTP ${okResponse.status}`);

  const badResponse = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", "x-cascade-signature": "v1=deadbeef" },
    body: alertBody,
  });
  parity("bad signature is rejected (401)", badResponse.status === 401, `HTTP ${badResponse.status}`);

  incident = await db.incident.findFirst({
    where: { title, teamId: platformTeam.id },
    include: { events: true },
    orderBy: { createdAt: "desc" },
  });
  parity("alert becomes an incident in the integration's team", Boolean(incident), incident?.id ?? "not found");
  if (!incident) throw new Error("Webhook did not create an incident; cannot continue.");
  parity(
    "incident starts Triggered with SEV-1 urgency",
    incident.status === "TRIGGERED" && incident.severity === "SEV1" && incident.urgency === "HIGH",
    `${incident.status}/${incident.severity}/${incident.urgency}`,
  );
  parity(
    "integration event is stored as accepted and linked",
    Boolean(
      await db.integrationEvent.findFirst({
        where: { incidentId: incident.id, status: "ACCEPTED" },
      }),
    ),
  );

  // Duplicate the exact same alert: a real PagerDuty would dedupe it.
  await postSigned(endpoint, integration.secret, alertBody);
  const duplicates = await db.incident.count({ where: { title, teamId: platformTeam.id } });
  gap("GAP: duplicate alerts are not deduplicated (PagerDuty groups/dedupes)", duplicates > 1, `${duplicates} incidents for one alert`);

  const autoNotifications = await db.notification.count({ where: { incidentId: incident.id } });
  gap(
    "GAP: triggering an incident does not auto-page the on-call person",
    autoNotifications === 0,
    `${autoNotifications} notifications created`,
  );

  // ---------------------------------------------------------------- Act 2: triage
  console.log("\n--- Act 2: the responder acknowledges, notes, resolves and reopens ---");
  const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  adminPage = await adminContext.newPage();
  await signIn(adminPage, "ada@cascade.dev");
  parity("admin signs in", adminPage.url().endsWith("/dashboard"));

  await adminPage.goto(`${BASE}/dashboard/incidents?q=${encodeURIComponent(token)}`, { waitUntil: "load" });
  await adminPage.waitForSelector("h1");
  parity("incident is findable in the feed by search", (await adminPage.locator(`text=${title}`).count()) > 0);
  await adminPage.screenshot({ path: path.join(outDir, "01-feed.png") });

  // Target the exact incident id: the feed may contain the duplicate from the
  // dedup probe above, so a title click is not deterministic.
  await adminPage.goto(`${BASE}/dashboard/incidents/${incident.id}`, { waitUntil: "load" });
  await adminPage.waitForSelector("h1");
  parity("incident detail renders the timeline", (await adminPage.locator("text=Timeline").count()) > 0);

  const ackButton = adminPage.locator('button:has-text("Acknowledge")');
  if ((await ackButton.count()) > 0) {
    await ackButton.click();
    await adminPage.waitForSelector("text=Incident acknowledged.", { timeout: 15000 });
  }
  const afterAck = await db.incident.findUnique({ where: { id: incident.id } });
  parity(
    "acknowledge moves to Acknowledged, stamps the time and claims ownership",
    afterAck.status === "ACKNOWLEDGED" && Boolean(afterAck.acknowledgedAt) && Boolean(afterAck.assigneeId),
    `${afterAck.status} assignee=${afterAck.assigneeId ? "set" : "none"}`,
  );

  await adminPage.fill("#note-message", `E2E note ${token}: latency back under 500ms.`);
  await adminPage.click('button:has-text("Add note")');
  await adminPage.waitForSelector("text=Note added.", { timeout: 15000 });
  parity(
    "note is written to the incident timeline",
    Boolean(await db.incidentEvent.findFirst({ where: { incidentId: incident.id, type: "NOTE" } })),
  );
  await adminPage.screenshot({ path: path.join(outDir, "02-incident-open.png") });

  await adminPage.click('button:has-text("Resolve")');
  await adminPage.waitForSelector("text=Incident resolved.", { timeout: 15000 });
  const afterResolve = await db.incident.findUnique({ where: { id: incident.id } });
  parity(
    "resolve moves to Resolved and stamps resolvedAt",
    afterResolve.status === "RESOLVED" && Boolean(afterResolve.resolvedAt),
    afterResolve.status,
  );
  parity("detail shows a resolution time", (await adminPage.locator("text=Resolved in").count()) > 0);

  await adminPage.click('button:has-text("Reopen")');
  await adminPage.waitForSelector("text=Incident reopened.", { timeout: 15000 });
  const afterReopen = await db.incident.findUnique({ where: { id: incident.id } });
  parity(
    "reopen returns to Triggered, clears resolvedAt and counts the reopen",
    afterReopen.status === "TRIGGERED" && afterReopen.resolvedAt === null && afterReopen.reopenCount === 1,
    `${afterReopen.status} reopens=${afterReopen.reopenCount}`,
  );

  const afterLifecycleNotifications = await db.notification.count({ where: { incidentId: incident.id } });
  gap(
    "GAP: acknowledge/resolve lifecycle events do not notify the assignee",
    afterLifecycleNotifications === 0,
    `${afterLifecycleNotifications} notifications created`,
  );

  // ---------------------------------------------------------------- Act 3: routing
  console.log("\n--- Act 3: on-call and escalation configuration ---");
  await adminPage.click('a:has-text("On-call")');
  await adminPage.waitForURL("**/dashboard/on-call", { timeout: 15000 });
  await adminPage.waitForSelector("h1");
  parity("on-call page shows who is on call now", (await adminPage.locator("text=On call now").count()) > 0);
  parity("seeded Platform on-call schedule is listed", (await adminPage.locator("text=Platform on-call").count()) > 0);
  await adminPage.screenshot({ path: path.join(outDir, "03-on-call.png") });

  await adminPage.click('a:has-text("Escalation policies")');
  await adminPage.waitForURL("**/dashboard/escalations", { timeout: 15000 });
  await adminPage.waitForSelector("h1");
  await adminPage.click('a:has-text("Platform escalation")');
  await adminPage.waitForURL(/dashboard\/escalations\/[a-z0-9]+/);
  await adminPage.waitForSelector("h1");
  parity(
    "policy shows ordered levels and a preview timeline",
    (await adminPage.locator("text=Escalation preview").count()) > 0 &&
      (await adminPage.locator('li:has-text("On-call schedule")').count()) >= 1,
  );
  await adminPage.screenshot({ path: path.join(outDir, "04-escalation.png") });

  const policy = await db.escalationPolicy.findFirst({
    where: { teamId: platformTeam.id },
    include: { rules: { orderBy: { position: "asc" } } },
  });
  parity(
    "policy is configured with ordered levels",
    Boolean(policy) && policy.rules.length > 0,
    policy ? `${policy.rules.length} levels` : "missing",
  );
  parity(
    "escalation preview pins the first notification to Immediately",
    (await adminPage.locator("text=Immediately").count()) > 0,
  );
  gap(
    "GAP: incident has no service or escalation-policy link",
    incident.serviceId === null,
    incident.serviceId ? "linked" : "no serviceId on the incident",
  );

  // ---------------------------------------------------------------- Act 4: status page
  console.log("\n--- Act 4: public status page (anonymous) ---");
  const anonContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const anonPage = await anonContext.newPage();
  await anonPage.goto(`${BASE}/status`, { waitUntil: "load" });
  await anonPage.waitForSelector("h1");
  parity("public status page loads without auth", (await anonPage.locator("h1").innerText()) === "System status");
  const activeSection = anonPage.locator('section:has-text("Active incidents")');
  parity("open incident appears under Active incidents", (await activeSection.locator(`text=${title}`).count()) > 0);
  await anonPage.screenshot({ path: path.join(outDir, "05-status-active.png"), fullPage: true });

  // ---------------------------------------------------------------- Act 5: RBAC
  console.log("\n--- Act 5: viewer is read-only ---");
  const viewerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const viewerPage = await viewerContext.newPage();
  await signIn(viewerPage, "priya@cascade.dev");
  await viewerPage.goto(`${BASE}/dashboard/incidents/${incident.id}`, { waitUntil: "load" });
  await viewerPage.waitForSelector("h1");
  parity(
    "viewer sees the incident but no acknowledge/resolve controls",
    (await viewerPage.locator('button:has-text("Acknowledge")').count()) === 0 &&
      (await viewerPage.locator("text=this incident is read-only").count()) > 0,
  );
  await viewerPage.goto(`${BASE}/dashboard/incidents`, { waitUntil: "load" });
  await viewerPage.waitForSelector("h1");
  parity("viewer has no New incident button", (await viewerPage.locator('button:has-text("New incident")').count()) === 0);

  // ---------------------------------------------------------------- Act 6: close the loop
  console.log("\n--- Act 6: resolve for real, history updates ---");
  await adminPage.goto(`${BASE}/dashboard/incidents/${incident.id}`, { waitUntil: "load" });
  await adminPage.waitForSelector("h1");
  await adminPage.click('button:has-text("Resolve")');
  await adminPage.waitForSelector("text=Incident resolved.", { timeout: 15000 });
  const finalState = await db.incident.findUnique({ where: { id: incident.id } });
  parity("final resolve leaves the incident Resolved", finalState.status === "RESOLVED");

  // The dedup probe left a duplicate open; close it so the status page is clean.
  await db.incident.updateMany({
    where: { title, teamId: platformTeam.id, id: { not: incident.id }, status: { not: "RESOLVED" } },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });

  await anonPage.reload({ waitUntil: "load" });
  await anonPage.waitForSelector("h1");
  const historySection = anonPage.locator('section:has-text("Incident history")');
  parity(
    "resolved incident moves out of Active into Incident history",
    (await activeSection.locator(`text=${title}`).count()) === 0 &&
      (await historySection.locator(`text=${title}`).count()) > 0,
  );
  await anonPage.screenshot({ path: path.join(outDir, "06-status-history.png"), fullPage: true });

  // ---------------------------------------------------------------- Cleanup
  // The duplicate incident from the dedup probe is left resolved so it does not
  // keep the status page degraded forever.
  await db.incident.updateMany({
    where: { title, teamId: platformTeam.id, status: { not: "RESOLVED" } },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
} catch (error) {
  console.error("\nSCENARIO ABORTED:", error.message);
  results.push({ kind: "PARITY", label: "scenario completed", ok: false, detail: error.message, status: "FAIL" });
} finally {
  await browser.close().catch(() => {});
  await db.$disconnect().catch(() => {});
}

const passed = results.filter((r) => r.ok && r.kind === "PARITY").length;
const parityTotal = results.filter((r) => r.kind === "PARITY").length;
const gaps = results.filter((r) => r.ok && r.kind === "GAP").length;
const failed = results.filter((r) => !r.ok && r.kind === "PARITY").length;

const report = {
  scenario: title,
  ranAt: new Date().toISOString(),
  base: BASE,
  incidentId: incident?.id ?? null,
  summary: { parityPassed: passed, parityTotal, knownGaps: gaps, failed },
  results,
};
fs.writeFileSync(path.join(outDir, `report-${runId}.json`), JSON.stringify(report, null, 2));

console.log("\n============================================================");
console.log(`Parity checks: ${passed}/${parityTotal} passed, ${failed} failed`);
console.log(`Known PagerDuty gaps confirmed: ${gaps}`);
console.log(`Report: ${path.join(outDir, `report-${runId}.json`)}`);
console.log("============================================================");
process.exit(failed === 0 ? 0 : 1);
