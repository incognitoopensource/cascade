import fs from "node:fs";
const names = ["schedule-basics","schedule-examples","shift-based","my-on-call"];
const out = {};
for (const name of names) {
  const d = JSON.parse(fs.readFileSync(`evidence/phase3/${name}.result.json`, "utf8"));
  const steps = d.normalized_result.steps;
  const last = steps[steps.length - 1];
  const a11y = last.artifacts.accessibility?.value?.text ?? "";
  const shot = last.artifacts.screenshot?.value;
  if (shot?.data_base64) fs.writeFileSync(`evidence/phase3/${name}-screenshot.png`, Buffer.from(shot.data_base64, "base64"));
  fs.writeFileSync(`evidence/phase3/${name}.a11y.txt`, a11y);
  out[name] = { evidence_id: d.evidence_id, url: last.after_url?.url, a11y_chars: a11y.length };
}
fs.writeFileSync("evidence/phase3/index.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
