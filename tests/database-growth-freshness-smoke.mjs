import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
execFileSync("npm", ["run", "database:growth:status"], { stdio: "inherit" });
execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });

const status = execFileSync("git", ["status", "--short", "--", "database-growth/reports/status.json", "database-growth/reports/status.md"], { encoding: "utf8" }).trim();

if (status) {
  throw new Error(`database growth freshness failed. Working tree is dirty:\n${status}`);
}

console.log("PASS: database growth freshness smoke test passed.");
