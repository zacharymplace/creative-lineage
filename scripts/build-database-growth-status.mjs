import fs from "node:fs";

const ledgerPath = "database-growth/ledger.schema.json";
const jsonPath = "database-growth/reports/status.json";
const mdPath = "database-growth/reports/status.md";

const ledger = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
const entries = Array.isArray(ledger.entries) ? ledger.entries : [];
const active = entries.filter((entry) => entry.status === "active");

const status = {
  ok: true,
  source: ledgerPath,
  entries: entries.length,
  active: active.length,
  generatedAt: new Date().toISOString(),
  nextActions: active.map((entry) => ({
    id: entry.id,
    domain: entry.domain,
    status: entry.status,
    nextAction: entry.nextAction
  }))
};

fs.mkdirSync("database-growth/reports", { recursive: true });
fs.writeFileSync(jsonPath, `${JSON.stringify(status, null, 2)}\n`);

const lines = [
  "# Database Growth Status",
  "",
  `- Entries: **${status.entries}**`,
  `- Active: **${status.active}**`,
  `- Source: \`${ledgerPath}\``,
  "",
  "## Active next actions",
  ""
];

for (const entry of status.nextActions) {
  lines.push(`- **${entry.domain ?? entry.id}** — ${entry.nextAction}`);
}

fs.writeFileSync(mdPath, `${lines.join("\n")}\n`);

console.log(JSON.stringify({
  ok: true,
  report: mdPath,
  json: jsonPath,
  entries: status.entries,
  active: status.active
}, null, 2));
