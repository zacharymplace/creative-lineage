import fs from "node:fs";

const ledgerPath = "database-growth/ledger.schema.json";
const nextPath = "database-growth/reports/next.json";
const outPath = "database-growth/reports/apply-next.md";

const data = JSON.parse(fs.readFileSync(nextPath, "utf8"));

if (!data.ok || !data.next) {
  const lines = [
    "# Database Growth Apply",
    "",
    "- Status: **noop**",
    "- Reason: No database growth next action available.",
    `- Source: \`${nextPath}\``
  ];

  fs.writeFileSync(outPath, lines.join("\n") + "\n");

  console.log(JSON.stringify({
    ok: true,
    noop: true,
    report: outPath,
    applied: null
  }, null, 2));

  process.exit(0);
}

const next = data.next;

const ledger = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
const entries = Array.isArray(ledger.entries) ? ledger.entries : [];
const entry = entries.find((item) => item.id === next.id);

if (!entry) {
  throw new Error(`database growth ledger entry not found: ${next.id}`);
}

entry.status = "completed";
entry.completedAt = new Date().toISOString();
entry.appliedAction = next.nextAction;

fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");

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

console.log(JSON.stringify({
  ok: true,
  report: outPath,
  mutated: ledgerPath,
  applied: next.id
}, null, 2));
