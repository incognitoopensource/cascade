import fs from "node:fs";
import path from "node:path";

const dir = path.dirname(new URL(import.meta.url).pathname);
const names = ["homepage", "signup", "login"];
const out = {};

for (const name of names) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, `${name}.result.json`), "utf8"));
  const steps = d.normalized_result.steps;
  const last = steps[steps.length - 1];
  const a11y = last.artifacts.accessibility?.value?.text ?? "";
  const dom = last.artifacts.dom?.value?.text ?? "";
  const shot = last.artifacts.screenshot?.value;

  if (shot?.data_base64) {
    fs.writeFileSync(path.join(dir, `${name}-screenshot.png`), Buffer.from(shot.data_base64, "base64"));
  }

  const pick = (re, max = 200) => {
    const m = dom.match(re);
    return m ? m[1].replace(/\s+/g, " ").trim().slice(0, max) : null;
  };
  const attrs = (tag) => {
    const tags = [...dom.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "gi"))].map((m) => m[0]);
    const list = [];
    for (const t of tags) {
      const get = (a) => {
        const r = t.match(new RegExp(`${a}="([^"]*)"`, "i"));
        return r ? r[1] : null;
      };
      const label = get("aria-label") || get("placeholder") || get("name") || get("id");
      list.push({ type: get("type"), name: get("name"), id: get("id"), placeholder: get("placeholder"), ariaLabel: get("aria-label"), label });
    }
    return list;
  };
  const links = [...dom.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((m) => ({ href: m[1], text: m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() }))
    .filter((l) => l.text)
    .slice(0, 40);

  out[name] = {
    evidence_id: d.evidence_id,
    provider: d.provider?.id,
    finalUrl: last.after_url?.url,
    title: pick(/<title[^>]*>([\s\S]*?)<\/title>/i),
    h1: pick(/<h1[^>]*>([\s\S]*?)<\/h1>/i, 300),
    a11y_text: a11y.slice(0, 4000),
    inputs: attrs("input").slice(0, 30),
    selects: attrs("select").slice(0, 10),
    buttons: [...dom.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)]
      .map((m) => m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .slice(0, 30),
    links,
  };
}

fs.writeFileSync(path.join(dir, "study-summary.json"), JSON.stringify(out, null, 2));
for (const [name, v] of Object.entries(out)) {
  console.log(`\n===== ${name} =====`);
  console.log("url:", v.finalUrl, "| title:", v.title);
  console.log("h1:", v.h1);
  console.log("buttons:", v.buttons.slice(0, 12).join(" | "));
  console.log("inputs:", v.inputs.filter((i) => i.type !== "hidden").slice(0, 12).map((i) => `${i.type ?? "?"}:${i.name ?? i.id ?? i.placeholder ?? i.ariaLabel}`).join(" | "));
}
