import fs from "node:fs";
import { execFileSync } from "node:child_process";

const nextPath = "database-growth/reports/next.json";
const nextMdPath = "database-growth/reports/next.md";
const generated = "database-growth/reports/apply-next.md";

function restoreGeneratedReports() {
  execFileSync("git", ["restore",
    "database-growth/ledger.schema.json",
    "database-growth/reports/status.json",
    "database-growth/reports/status.md",
    "database-growth/reports/next.json",
    "database-growth/reports/next.md",
    "interest-lanes/reports/next.json",
    "interest-lanes/reports/next.md",
    "interest-lanes/reports/rotation-pressure.json",
    "interest-lanes/reports/rotation-pressure.md",
    "interest-lanes/reports/summary.json",
    "interest-lanes/reports/summary.md",
    "reports/operator-brief.json",
    "reports/operator-brief.md"
  ], { stdio: "inherit" });

  fs.rmSync("database-growth/reports/apply-next.md", { force: true });
}


function restoreArtifacts() {
  execFileSync("git", ["restore", nextPath, nextMdPath], { stdio: "inherit" });
  fs.rmSync(generated, { force: true });
}

try {
  fs.rmSync(generated, { force: true });

  fs.writeFileSync(nextPath, JSON.stringify({
    ok: true,
    source: "database-growth/ledger.schema.json",
    next: null
  }, null, 2) + "\n");

  fs.writeFileSync(nextMdPath, [
    "# Database Growth Next",
    "",
    "- Source: `database-growth/ledger.schema.json`",
    "- Next: none"
  ].join("\n") + "\n");

  execFileSync("npm", ["run", "database:growth:apply"], { stdio: "inherit" });

  const report = fs.readFileSync(generated, "utf8");
  if (!report.includes("Status: **noop**")) throw new Error("noop report missing status");
  if (!report.includes("No database growth next action available")) throw new Error("noop report missing reason");

  console.log("PASS: database growth apply noop smoke test passed.");
} finally {
  restoreGeneratedReports();
}
