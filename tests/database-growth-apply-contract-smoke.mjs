import fs from "node:fs";
import { execFileSync } from "node:child_process";

const generated = "database-growth/reports/apply-next.md";

function restoreArtifacts() {
  execFileSync("git", [
    "restore",
    "database-growth/ledger.schema.json",
    "database-growth/reports/next.json",
    "database-growth/reports/next.md",
    "database-growth/reports/status.json",
    "database-growth/reports/status.md",
    "interest-lanes/reports/next.json",
    "interest-lanes/reports/next.md",
    "interest-lanes/reports/rotation-pressure.json",
    "interest-lanes/reports/rotation-pressure.md",
    "interest-lanes/reports/summary.json",
    "interest-lanes/reports/summary.md",
    "reports/operator-brief.json",
    "reports/operator-brief.md"
  ], { stdio: "inherit" });

  fs.rmSync(generated, { force: true });
}

try {
  restoreArtifacts();

  execFileSync("npm", ["run", "database:growth:next"], { stdio: "inherit" });
  execFileSync("npm", ["run", "database:growth:apply"], { stdio: "inherit" });

  if (!fs.existsSync(generated)) {
    throw new Error("apply report was not generated.");
  }

  restoreArtifacts();

  const status = execFileSync("git", ["status", "--short"], {
    encoding: "utf8"
  }).trim();

  if (status) {
    throw new Error(`database growth apply contract left repo dirty:\n${status}`);
  }

  console.log("PASS: database growth apply contract smoke test passed.");
} finally {
  restoreArtifacts();
}
