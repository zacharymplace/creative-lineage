import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/build-database-growth-status.mjs"], { stdio: "inherit" });

const report = fs.readFileSync("database-growth/reports/status.md", "utf8");
const json = JSON.parse(fs.readFileSync("database-growth/reports/status.json", "utf8"));

const required = [
  "# Database Growth Status",
  "- Entries: **",
  "- Active: **",
  "- Source: `database-growth/ledger.schema.json`",
  "## Active next actions"
];

for (const text of required) {
  if (!report.includes(text)) {
    throw new Error(`database growth status missing text: ${text}`);
  }
}

if (!json.ok || json.entries < 1 || json.active < 1) {
  throw new Error("database growth status JSON is invalid");
}

console.log("PASS: database growth status smoke test passed.");
