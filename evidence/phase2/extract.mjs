import fs from "node:fs";
const names = ["incidents-overview","navigate-incidents","incident-priority","create-incident"];
const out = {};
for (const name of names) {
  const d = JSON.parse(fs.readFileSync(`evidence/phase2/${name}.result.json`, "utf8"));
  const steps = d.normalized_result.steps;
  const last = steps[steps.length - 1];
  const a11y = last.artifacts.accessibility?.value?.text ?? "";
  const dom = last.artifacts.dom?.value?.text ?? "";
  const shot = last.artifacts.screenshot?.value;
  if (shot?.data_base64) fs.writeFileSync(`evidence/phase2/${name}-screenshot.png`, Buffer.from(shot.data_base64, "base64"));
  fs.writeFileSync(`evidence/phase2/${name}.a11y.txt`, a11y);
  out[name] = { evidence_id: d.evidence_id, url: last.after_url?.url, title: (dom.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]?.trim(), a11y_chars: a11y.length };
}
fs.writeFileSync("evidence/phase2/index.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
