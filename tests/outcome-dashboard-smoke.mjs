import fs from "node:fs";
import { execFileSync } from "node:child_process";

const dashboardJsonPath = "outcome-ledger/reports/dashboard-index.json";
const dashboardMdPath = "outcome-ledger/reports/dashboard-index.md";

const originalJson = fs.existsSync(dashboardJsonPath)
  ? fs.readFileSync(dashboardJsonPath, "utf8")
  : null;

const originalMd = fs.existsSync(dashboardMdPath)
  ? fs.readFileSync(dashboardMdPath, "utf8")
  : null;

try {
  execFileSync("npm", ["run", "outcome:dashboard"], { stdio: "pipe" });

  const dashboard = JSON.parse(fs.readFileSync(dashboardJsonPath, "utf8"));
  const md = fs.readFileSync(dashboardMdPath, "utf8");

  if (dashboard.ok !== true) {
    throw new Error("Expected dashboard ok=true.");
  }

  if (!["ready", "attention"].includes(dashboard.status)) {
    throw new Error("Expected dashboard status to be ready or attention.");
  }

  if (!dashboard.summary || typeof dashboard.summary.predictions !== "number") {
    throw new Error("Expected dashboard summary.predictions to be numeric.");
  }

  if (!Array.isArray(dashboard.nextActions) || dashboard.nextActions.length === 0) {
    throw new Error("Expected dashboard nextActions to be a non-empty array.");
  }

  for (const key of [
    "outcome",
    "calibration",
    "adaptiveWeights",
    "signalAttribution",
    "stalePredictions",
    "domainBalance",
    "confidenceAccuracy"
  ]) {
    if (!dashboard.sources?.[key]?.present) {
      throw new Error(`Expected source report to be present: ${key}`);
    }
  }

  if (!md.includes("# Outcome Dashboard Index")) {
    throw new Error("Expected dashboard markdown title.");
  }

  if (!md.includes("## Next actions")) {
    throw new Error("Expected dashboard markdown next actions section.");
  }

  console.log("PASS: outcome dashboard smoke test passed.");
} finally {
  if (originalJson === null) {
    fs.rmSync(dashboardJsonPath, { force: true });
  } else {
    fs.writeFileSync(dashboardJsonPath, originalJson);
  }

  if (originalMd === null) {
    fs.rmSync(dashboardMdPath, { force: true });
  } else {
    fs.writeFileSync(dashboardMdPath, originalMd);
  }
}
