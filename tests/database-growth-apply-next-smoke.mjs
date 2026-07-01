import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "database:growth:next"], { stdio: "inherit" });
execFileSync("npm", ["run", "database:growth:apply"], { stdio: "inherit" });

const report = fs.readFileSync("database-growth/reports/apply-next.md", "utf8");

for (const snippet of [
  "# Database Growth Apply",
  "Selected next:",
  "Next action:",
  "Apply Checklist",
  "Source: `database-growth/reports/next.json`"
]) {
  if (!report.includes(snippet)) {
    throw new Error(`database growth apply report missing: ${snippet}`);
  }
}

console.log("PASS: database growth apply next smoke test passed.");
