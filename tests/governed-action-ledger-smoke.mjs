import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });
execFileSync("node", ["scripts/record-governed-action.mjs"], { stdio: "inherit" });

const ledger = JSON.parse(fs.readFileSync("reports/governed-actions/ledger.json", "utf8"));
const report = fs.readFileSync("reports/governed-actions/ledger.md", "utf8");

if (!ledger.ok) throw new Error("ledger ok flag missing.");
if (!Array.isArray(ledger.entries)) throw new Error("ledger entries missing.");
if (ledger.entries.length < 1) throw new Error("ledger has no entries.");

const latest = ledger.entries.at(-1);
for (const key of ["mode", "lane", "action", "reason", "threshold"]) {
  if (!(key in latest)) throw new Error(`latest ledger entry missing ${key}.`);
}

if (!report.includes("# Governed Action Ledger")) {
  throw new Error("ledger markdown missing title.");
}

console.log("PASS: governed action ledger smoke test passed.");
