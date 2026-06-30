import fs from "node:fs";

const summary = JSON.parse(fs.readFileSync("interest-lanes/reports/summary.json", "utf8"));

const lanes = summary.lanes ?? summary.activeLanes ?? [];
if (!Array.isArray(lanes) || lanes.length === 0) {
  throw new Error("Interest summary must expose lanes.");
}

for (const lane of lanes) {
  if (lane.status && lane.status !== "active") continue;

  if (!lane.name && !lane.id) {
    throw new Error("Active lane missing name/id.");
  }

  if (!lane.nextAction) {
    throw new Error(`Active lane ${lane.id ?? lane.name} missing nextAction.`);
  }

  if (!lane.report) {
    throw new Error(`Active lane ${lane.id ?? lane.name} missing report source.`);
  }
}

console.log("PASS: interest lane seed gate smoke test passed.");
