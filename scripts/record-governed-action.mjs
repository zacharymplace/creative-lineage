import fs from "node:fs";

const briefPath = "reports/operator-brief.json";
const ledgerPath = "reports/governed-actions/ledger.json";
const ledgerMdPath = "reports/governed-actions/ledger.md";

if (!fs.existsSync(briefPath)) {
  throw new Error("Missing reports/operator-brief.json. Run npm run operator:brief first.");
}

const brief = JSON.parse(fs.readFileSync(briefPath, "utf8"));
const action = brief.governedAction;

if (!action) {
  throw new Error("operator brief missing governedAction.");
}

fs.mkdirSync("reports/governed-actions", { recursive: true });

const LEDGER_LIMIT = 25;

const ledger = fs.existsSync(ledgerPath)
  ? JSON.parse(fs.readFileSync(ledgerPath, "utf8"))
  : { ok: true, entries: [] };

const entry = {
  recordedAt: new Date().toISOString(),
  generatedAt: brief.generatedAt,
  mode: action.mode,
  currentNext: action.currentNext,
  currentNextPressure: action.currentNextPressure,
  recommendedLane: action.recommendedLane,
  recommendedPressure: action.recommendedPressure,
  delta: action.delta,
  threshold: action.threshold,
  lane: action.lane,
  action: action.action,
  reason: action.reason
};

const key = JSON.stringify({
  generatedAt: entry.generatedAt,
  mode: entry.mode,
  lane: entry.lane,
  action: entry.action,
  delta: entry.delta
});

const exists = ledger.entries.some((item) => JSON.stringify({
  generatedAt: item.generatedAt,
  mode: item.mode,
  lane: item.lane,
  action: item.action,
  delta: item.delta
}) === key);

if (!exists) {
  const entryKey = JSON.stringify({
  mode: entry.mode,
  lane: entry.lane,
  action: entry.action,
  currentNext: entry.currentNext,
  recommendedLane: entry.recommendedLane,
  delta: entry.delta,
  threshold: entry.threshold
});

const existingIndex = ledger.entries.findIndex((item) => JSON.stringify({
  mode: item.mode,
  lane: item.lane,
  action: item.action,
  currentNext: item.currentNext,
  recommendedLane: item.recommendedLane,
  delta: item.delta,
  threshold: item.threshold
}) === entryKey);

if (existingIndex >= 0) {
  ledger.entries.splice(existingIndex, 1);
}

ledger.entries.push(entry);
ledger.entries = ledger.entries.slice(-LEDGER_LIMIT);
}

ledger.ok = true;
ledger.count = ledger.entries.length;
ledger.updatedAt = new Date().toISOString();

fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");

const lines = [
  "# Governed Action Ledger",
  "",
  `Updated: ${ledger.updatedAt}`,
  "",
  `Entries: **${ledger.count}**`,
  "",
  "## Entries",
  ""
];

for (const item of ledger.entries.slice().reverse()) {
  lines.push(`- **${item.mode}** → ${item.lane}: ${item.action}`);
  lines.push(`  - Current: ${item.currentNext} (${item.currentNextPressure ?? "n/a"})`);
  lines.push(`  - Candidate: ${item.recommendedLane ?? "n/a"} (${item.recommendedPressure ?? "n/a"})`);
  lines.push(`  - Delta: ${item.delta ?? "n/a"} / threshold ${item.threshold ?? "n/a"}`);
  lines.push(`  - Reason: ${item.reason}`);
}

fs.writeFileSync(ledgerMdPath, lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  ledger: ledgerPath,
  report: ledgerMdPath,
  entries: ledger.count,
  recorded: !exists
}, null, 2));
