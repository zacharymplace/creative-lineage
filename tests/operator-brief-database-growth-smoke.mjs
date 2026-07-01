import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "database:growth:next"], { stdio: "inherit" });
execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

const report = fs.readFileSync("reports/operator-brief.md", "utf8");

if (!/database growth/i.test(report)) {
  throw new Error("operator brief missing database growth section");
}

for (const snippet of [
  "- Entries:",
  "- Active:",
  "- Source: `database-growth/reports/status.json`",
  "Selected next:",
  "Next action:",
  "Next source: `database-growth/reports/next.json`"
]) {
  if (!report.includes(snippet)) {
    throw new Error(`operator brief missing database growth text: ${snippet}`);
  }
}

console.log("PASS: operator brief database growth smoke test passed.");
