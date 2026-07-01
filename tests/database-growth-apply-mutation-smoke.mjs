import fs from "node:fs";
import { execFileSync } from "node:child_process";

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

const ledgerPath = "database-growth/ledger.schema.json";
const reportPath = "database-growth/reports/apply-next.md";

const before = fs.readFileSync(ledgerPath, "utf8");

try {
  execFileSync("npm", ["run", "database:growth:next"], { stdio: "inherit" });
  execFileSync("npm", ["run", "database:growth:apply"], { stdio: "inherit" });

  const ledger = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
  const entry = ledger.entries.find((item) => item.id === "seed-film-core");

  if (!entry) throw new Error("seed-film-core entry missing.");
  if (entry.status !== "completed") throw new Error("applied entry was not completed.");
  if (!entry.completedAt) throw new Error("applied entry missing completedAt.");
  if (!entry.appliedAction) throw new Error("applied entry missing appliedAction.");

  const report = fs.readFileSync(reportPath, "utf8");
  if (!report.includes("Selected next: **seed-film-core**")) {
    throw new Error("apply report missing selected next.");
  }

  console.log("PASS: database growth apply mutation smoke test passed.");
} finally {
  fs.writeFileSync(ledgerPath, before);
  fs.rmSync(reportPath, { force: true });
}
