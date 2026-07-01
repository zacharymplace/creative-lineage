import fs from "node:fs";
import { execFileSync } from "node:child_process";

const generated = "database-growth/reports/apply-next.md";

function restoreDatabaseGrowthArtifacts() {
  execFileSync("git", ["restore",
    "database-growth/ledger.schema.json",
    "database-growth/reports/next.json",
    "database-growth/reports/next.md",
    "database-growth/reports/status.json",
    "database-growth/reports/status.md"
  ], { stdio: "inherit" });
  fs.rmSync(generated, { force: true });
}

try {
  fs.rmSync(generated, { force: true });

  execFileSync("npm", ["run", "database:growth:next"], { stdio: "inherit" });
  execFileSync("npm", ["run", "database:growth:apply"], { stdio: "inherit" });

  if (!fs.existsSync(generated)) {
    throw new Error("database growth apply report was not generated.");
  }

  fs.rmSync(generated, { force: true });

  const status = execFileSync("git", ["status", "--short", "--", generated], {
    encoding: "utf8"
  }).trim();

  if (status) {
    throw new Error(`database growth apply report left git residue:\n${status}`);
  }

  console.log("PASS: database growth apply freshness smoke test passed.");
} finally {
  restoreDatabaseGrowthArtifacts();
}
