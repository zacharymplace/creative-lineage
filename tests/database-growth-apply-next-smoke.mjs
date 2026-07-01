import fs from "node:fs";
import { execFileSync } from "node:child_process";

function restoreDatabaseGrowthArtifacts() {
  execFileSync("git", ["restore",
    "database-growth/ledger.schema.json",
    "database-growth/reports/next.json",
    "database-growth/reports/next.md",
    "database-growth/reports/status.json",
    "database-growth/reports/status.md"
  ], { stdio: "inherit" });
  fs.rmSync("database-growth/reports/apply-next.md", { force: true });
}

try {
  execFileSync("npm", ["run", "database:growth:next"], { stdio: "inherit" });
  execFileSync("npm", ["run", "database:growth:apply"], { stdio: "inherit" });

  const report = fs.readFileSync("database-growth/reports/apply-next.md", "utf8");

  for (const snippet of [
    "# Database Growth Apply",
    "Selected next:",
    "Next action:",
    "Source: `database-growth/reports/next.json`"
  ]) {
    if (!report.includes(snippet)) {
      throw new Error(`database growth apply report missing: ${snippet}`);
    }
  }

  console.log("PASS: database growth apply next smoke test passed.");
} finally {
  restoreDatabaseGrowthArtifacts();
}
