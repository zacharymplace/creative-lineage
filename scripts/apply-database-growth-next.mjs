import fs from "node:fs";

const nextPath = "database-growth/reports/next.json";
const outPath = "database-growth/reports/apply-next.md";

const data = JSON.parse(fs.readFileSync(nextPath, "utf8"));
if (!data.ok || !data.next) throw new Error("No database growth next action available.");

const next = data.next;

const lines = [
  "# Database Growth Apply",
  "",
  `- Selected next: **${next.id}**`,
  `- Target: ${next.target}`,
  `- Next action: ${next.nextAction}`,
  `- Source: \`${nextPath}\``,
  "",
  "## Apply Checklist",
  "",
  "- Add or update the relevant source data entry.",
  "- Run the matching lane validator.",
  "- Run `npm run database:growth:status`.",
  "- Run `npm run database:growth:next`.",
  "- Run `npm test` before commit."
];

fs.writeFileSync(outPath, lines.join("\n") + "\n");

console.log(JSON.stringify({ ok: true, report: outPath, applied: next.id }, null, 2));
