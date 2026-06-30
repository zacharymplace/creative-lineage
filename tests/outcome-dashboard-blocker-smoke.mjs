import fs from "node:fs";
import { execFileSync } from "node:child_process";

const sourcePath = "outcome-ledger/reports/confidence-accuracy.json";
const dashboardJsonPath = "outcome-ledger/reports/dashboard-index.json";
const dashboardMdPath = "outcome-ledger/reports/dashboard-index.md";

const originalSource = fs.readFileSync(sourcePath, "utf8");
const originalDashboardJson = fs.existsSync(dashboardJsonPath) ? fs.readFileSync(dashboardJsonPath, "utf8") : null;
const originalDashboardMd = fs.existsSync(dashboardMdPath) ? fs.readFileSync(dashboardMdPath, "utf8") : null;

try {
  fs.rmSync(sourcePath, { force: true });

  execFileSync("npm", ["run", "outcome:dashboard"], { stdio: "pipe" });

  const dashboard = JSON.parse(fs.readFileSync(dashboardJsonPath, "utf8"));
  const md = fs.readFileSync(dashboardMdPath, "utf8");

  if (dashboard.status !== "attention") {
    throw new Error("Expected dashboard status=attention when a source report is missing.");
  }

  if (!Array.isArray(dashboard.blockers) || dashboard.blockers.length === 0) {
    throw new Error("Expected dashboard blockers when a source report is missing.");
  }

  if (dashboard.sources?.confidenceAccuracy?.present !== false) {
    throw new Error("Expected confidenceAccuracy source to be marked missing.");
  }

  if (!md.includes("Status: **attention**")) {
    throw new Error("Expected dashboard markdown to show attention status.");
  }

  if (!md.includes("Missing confidenceAccuracy report")) {
    throw new Error("Expected dashboard markdown to include missing confidenceAccuracy blocker.");
  }

  console.log("PASS: outcome dashboard blocker smoke test passed.");
} finally {
  fs.writeFileSync(sourcePath, originalSource);

  if (originalDashboardJson === null) {
    fs.rmSync(dashboardJsonPath, { force: true });
  } else {
    fs.writeFileSync(dashboardJsonPath, originalDashboardJson);
  }

  if (originalDashboardMd === null) {
    fs.rmSync(dashboardMdPath, { force: true });
  } else {
    fs.writeFileSync(dashboardMdPath, originalDashboardMd);
  }
}
