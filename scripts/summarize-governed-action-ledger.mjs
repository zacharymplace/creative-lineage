import fs from "node:fs";

const ledgerPath = "reports/governed-actions/ledger.json";
const ledger = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
const entries = Array.isArray(ledger.entries) ? ledger.entries : [];

const latest = entries.at(-1) ?? null;

const byMode = entries.reduce((acc, entry) => {
  acc[entry.mode] = (acc[entry.mode] ?? 0) + 1;
  return acc;
}, {});

const byLane = entries.reduce((acc, entry) => {
  acc[entry.lane] = (acc[entry.lane] ?? 0) + 1;
  return acc;
}, {});

console.log(JSON.stringify({
  ok: true,
  ledger: ledgerPath,
  entries: entries.length,
  latest,
  byMode,
  byLane
}, null, 2));
