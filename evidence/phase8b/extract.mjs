import fs from "node:fs";
const names = ["services-and-integrations","service-directory","service-profile"];
const out = {};
for (const name of names) {
  const d = JSON.parse(fs.readFileSync(`evidence/phase8b/${name}.result.json`, "utf8"));
  const s = d.normalized_result.steps.at(-1);
  const a11y = s.artifacts.accessibility?.value?.text ?? "";
  const shot = s.artifacts.screenshot?.value;
  if (shot?.data_base64) fs.writeFileSync(`evidence/phase8b/${name}-screenshot.png`, Buffer.from(shot.data_base64, "base64"));
  fs.writeFileSync(`evidence/phase8b/${name}.a11y.txt`, a11y);
  out[name] = { evidence_id: d.evidence_id, url: s.after_url?.url, a11y_chars: a11y.length };
}
fs.writeFileSync("evidence/phase8b/index.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
