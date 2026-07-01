import fs from "node:fs";
import { execFileSync } from "node:child_process";


try {
  execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

  const brief = JSON.parse(fs.readFileSync("reports/operator-brief.json", "utf8"));
  const report = fs.readFileSync("reports/operator-brief.md", "utf8");

  const action = brief.governedAction;
  if (!action) throw new Error("operator brief missing governedAction.");

  for (const key of [
    "mode",
    "lane",
    "action",
    "recommendedLane",
    "recommendedPressure",
    "currentNext",
    "currentNextPressure",
    "delta",
    "threshold"
  ]) {
    if (!(key in action)) throw new Error(`governedAction missing ${key}.`);
  }

  if (!["human-approved-rotation", "human-approved-action"].includes(action.mode)) {
    throw new Error(`invalid governedAction mode: ${action.mode}`);
  }

  if (typeof action.recommendedPressure !== "number") {
    throw new Error("recommendedPressure must be numeric.");
  }
  if (typeof action.currentNextPressure !== "number") {
    throw new Error("currentNextPressure must be numeric.");
  }
  if (typeof action.delta !== "number") {
    throw new Error("delta must be numeric.");
  }
  if (typeof action.threshold !== "number" || action.threshold <= 0) {
    throw new Error("threshold must be positive numeric.");
  }

  const expectedDelta = Number((action.recommendedPressure - action.currentNextPressure).toFixed(2));
  const actualDelta = Number(action.delta.toFixed(2));
  if (actualDelta !== expectedDelta) {
    throw new Error(`delta mismatch: expected ${expectedDelta}, got ${actualDelta}`);
  }

  const expectedMode = action.delta >= action.threshold ? "human-approved-rotation" : "human-approved-action";
  if (action.mode !== expectedMode) {
    throw new Error(`mode mismatch: expected ${expectedMode}, got ${action.mode}`);
  }

  for (const section of [
    "## Recommended governed action",
    "Current next:",
    "Rotation candidate:",
    "Delta:",
    "Threshold:"
  ]) {
    if (!report.includes(section)) {
      throw new Error(`operator brief missing governed action text: ${section}`);
    }
  }

  console.log("PASS: operator brief governed action smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
