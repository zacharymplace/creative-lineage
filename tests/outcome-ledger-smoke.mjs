import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "outcome:report"], {
  stdio: "inherit"
});

const report = JSON.parse(fs.readFileSync("outcome-ledger/reports/outcome-report.json", "utf8"));

if (!report.ok) {
  throw new Error("Expected outcome report to return ok.");
}

for (const key of ["predictions", "resolved", "unresolved"]) {
  if (!Number.isFinite(report[key])) {
    throw new Error(`Expected numeric ${key}.`);
  }
}

if (report.predictions > 0 && !report.latestPrediction?.itemId) {
  throw new Error("Expected latestPrediction to include itemId when predictions exist.");
}

const markdown = fs.readFileSync("outcome-ledger/reports/outcome-report.md", "utf8");

if (!markdown.includes("# Outcome Ledger Report")) {
  throw new Error("Expected outcome report Markdown heading.");
}

console.log("PASS: outcome ledger smoke test passed.");
