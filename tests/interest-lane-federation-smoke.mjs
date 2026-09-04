import fs from "node:fs";
import { spawnSync } from "node:child_process";

const REGISTRY = "interest-lanes/data/registry.json";
const BUILDER = "interest-lanes/food/scripts/build-food-status.mjs";
const REPORT = "interest-lanes/food/reports/status.json";

const registry = JSON.parse(fs.readFileSync(REGISTRY, "utf8"));
const federated = registry.filter((lane) => lane.externalSystem);

if (federated.length === 0) {
  throw new Error("Expected at least one federated lane in the registry.");
}

// A federated lane is only closed when it actually produces a local report.
for (const lane of federated) {
  if (!lane.report) {
    throw new Error(`Federated lane ${lane.id} has no report; the federation is not closed.`);
  }
  if (!fs.existsSync(lane.report)) {
    throw new Error(`Federated lane ${lane.id} points at a missing report: ${lane.report}`);
  }
}

const run = spawnSync(process.execPath, [BUILDER], { encoding: "utf8" });
if (run.status !== 0) {
  throw new Error(`Food lane builder failed:\n${run.stderr}`);
}

const status = JSON.parse(fs.readFileSync(REPORT, "utf8"));

for (const key of ["ok", "lane", "external", "counts", "nextCandidate", "topSignals"]) {
  if (!(key in status)) throw new Error(`Food lane report missing field: ${key}`);
}

// build-interest-summary reads exactly these two off a lane report.
if (typeof status.counts !== "object" || status.counts === null) {
  throw new Error("Food lane report counts must be an object.");
}
if (!status.nextCandidate?.title) {
  throw new Error("Food lane report nextCandidate must carry a title.");
}

// The report must be deterministic, or it will churn the working tree on every
// run and break the CI cleanliness gate.
if ("generatedAt" in status) {
  throw new Error("Food lane report must not embed generatedAt; it has to stay deterministic.");
}

const first = fs.readFileSync(REPORT, "utf8");
const rerun = spawnSync(process.execPath, [BUILDER], { encoding: "utf8" });
if (rerun.status !== 0) {
  throw new Error(`Food lane builder failed on rerun:\n${rerun.stderr}`);
}
if (fs.readFileSync(REPORT, "utf8") !== first) {
  throw new Error("Food lane report is not deterministic across consecutive runs.");
}

// Absence of the external repo must degrade, not crash.
const degraded = spawnSync(process.execPath, [BUILDER], {
  encoding: "utf8",
  env: { ...process.env, TASTEGRAPH_PATH: "/nonexistent-tastegraph-path" }
});
if (degraded.status !== 0) {
  throw new Error(`Food lane builder must not fail when TasteGraph is absent:\n${degraded.stderr}`);
}
const degradedStatus = JSON.parse(fs.readFileSync(REPORT, "utf8"));
if (degradedStatus.external.available !== false) {
  throw new Error("Food lane report must mark the external system unavailable when it is missing.");
}

// Restore the connected report so the run leaves nothing behind.
spawnSync(process.execPath, [BUILDER], { encoding: "utf8" });

// A federated lane must be scored as an active lane, or federating a lane
// silently demotes it to the bottom of the rotation forever.
const pressure = JSON.parse(fs.readFileSync("interest-lanes/reports/rotation-pressure.json", "utf8"));
for (const lane of federated) {
  const scored = pressure.lanes.find((entry) => entry.id === lane.id);
  if (!scored) throw new Error(`Federated lane ${lane.id} is missing from rotation pressure.`);
  const peers = pressure.lanes.filter((entry) => entry.status === "active" && entry.nextAction);
  const floor = Math.min(...peers.map((entry) => entry.rotationPressure));
  if (scored.rotationPressure < floor) {
    throw new Error(
      `Federated lane ${lane.id} scored ${scored.rotationPressure}, below every active peer (${floor}). ` +
      "external-active lanes must earn the same base pressure as active ones."
    );
  }
}

console.log("PASS: interest lane federation smoke test passed.");
