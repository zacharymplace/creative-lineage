import fs from "node:fs";

const exists = (path) => fs.existsSync(path);

const status = [
  {
    adapter: "Letterboxd",
    preview: exists("scripts/import-letterboxd-ratings.mjs"),
    apply: exists("scripts/apply-letterboxd-ratings.mjs"),
    guarded: exists("tests/letterboxd-apply-guard.mjs"),
    docs: exists("imports/letterboxd/README.md")
  },
  {
    adapter: "IMDb",
    preview: exists("scripts/import-imdb-ratings.mjs"),
    apply: exists("scripts/apply-imdb-ratings.mjs"),
    guarded: exists("tests/imdb-apply-guard.mjs"),
    docs: exists("imports/imdb/README.md")
  }
];

const lines = [
  "# Creative Lineage Import Status",
  "",
  "| Adapter | Preview | Apply | Guarded | Docs |",
  "|---|---:|---:|---:|---:|"
];

for (const item of status) {
  lines.push(
    `| ${item.adapter} | ${item.preview ? "yes" : "no"} | ${item.apply ? "yes" : "no"} | ${item.guarded ? "yes" : "no"} | ${item.docs ? "yes" : "no"} |`
  );
}

lines.push("");
lines.push("## Interpretation");
lines.push("");
lines.push("- Letterboxd is the primary import lane: preview is available, apply is gated, and mutation guard coverage exists.");
lines.push("- IMDb is currently preview-only.");
lines.push("- External account data should feed Creative Lineage as signals, not become the core data owner.");

fs.writeFileSync("reports/import-status.md", lines.join("\n") + "\n");
fs.writeFileSync("reports/import-status.json", JSON.stringify(status, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  adapters: status.length,
  report: "reports/import-status.md",
  json: "reports/import-status.json"
}, null, 2));
