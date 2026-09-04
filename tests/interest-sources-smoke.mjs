import fs from "node:fs";
import { spawnSync } from "node:child_process";

const SCHEMA = "interest-lanes/schemas/source.schema.json";
const REGISTRY = "interest-lanes/sources/data/registry.json";
const VALIDATOR = "interest-lanes/sources/scripts/validate-sources.mjs";
const BUILDER = "interest-lanes/sources/scripts/build-sources-status.mjs";
const REVIEW = "interest-lanes/sources/scripts/record-source-review.mjs";
const REPORT = "interest-lanes/sources/reports/status.json";

const run = (script, args = []) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });

const schema = JSON.parse(fs.readFileSync(SCHEMA, "utf8"));
for (const role of ["capture", "canonical"]) {
  if (!schema.properties.role.enum.includes(role)) {
    throw new Error(`Source schema must allow the "${role}" role.`);
  }
}

if (run(VALIDATOR).status !== 0) {
  throw new Error(`Source registry failed validation:\n${run(VALIDATOR).stderr}`);
}

const original = fs.readFileSync(REGISTRY, "utf8");

// The gate must bite on the two failures that actually matter: a domain pointing
// at a lane that does not exist, and a capture source that promotes nowhere.
const probes = [
  {
    name: "domain feeding an unknown lane",
    mutate: (registry) => { registry[0].domains[0].feeds = ["no-such-lane"]; },
    expect: /unknown lane/
  },
  {
    name: "capture source with no promotion target",
    mutate: (registry) => { registry.find((s) => s.role === "capture").promotesTo = null; },
    expect: /dead end/
  },
  {
    name: "authored source with no promotion target",
    mutate: (registry) => { registry.find((s) => s.role === "authored").promotesTo = null; },
    expect: /dead end/
  }
];

try {
  for (const probe of probes) {
    const registry = JSON.parse(original);
    probe.mutate(registry);
    fs.writeFileSync(REGISTRY, `${JSON.stringify(registry, null, 2)}\n`);
    const result = run(VALIDATOR);
    if (result.status === 0 || !probe.expect.test(result.stderr)) {
      throw new Error(`Validator did not reject: ${probe.name}`);
    }
  }
} finally {
  fs.writeFileSync(REGISTRY, original);
}

if (run(VALIDATOR).status !== 0) {
  throw new Error("Source registry was not restored cleanly after probes.");
}

// Report must be deterministic, or it churns the tree on every run.
if (run(BUILDER).status !== 0) throw new Error("Source status builder failed.");
const first = fs.readFileSync(REPORT, "utf8");
if (run(BUILDER).status !== 0) throw new Error("Source status builder failed on rerun.");
if (fs.readFileSync(REPORT, "utf8") !== first) {
  throw new Error("Source status report is not deterministic across consecutive runs.");
}

const status = JSON.parse(first);
if ("generatedAt" in status) {
  throw new Error("Source status report must not embed generatedAt.");
}
for (const key of ["counts", "sources", "laneCoverage", "unmappedDomains", "nextCandidate"]) {
  if (!(key in status)) throw new Error(`Source status missing field: ${key}`);
}

const registryNow = JSON.parse(fs.readFileSync(REGISTRY, "utf8"));
for (const source of registryNow) {
  if (source.role !== "canonical" && !source.promotesTo) {
    throw new Error(`Source ${source.id} is ${source.role} but promotes nowhere.`);
  }
}

// Lane supply must stay three-valued. Collapsing "engine" into "none" would
// report an engine-backed lane as starved, which is the opposite of true.
const lanes = JSON.parse(fs.readFileSync("interest-lanes/data/registry.json", "utf8"));
for (const lane of status.laneCoverage) {
  if (!["source", "engine", "none"].includes(lane.supply)) {
    throw new Error(`Lane ${lane.id} has invalid supply "${lane.supply}".`);
  }
}
for (const lane of lanes.filter((entry) => entry.externalSystem)) {
  const covered = status.laneCoverage.find((entry) => entry.id === lane.id);
  if (covered.supply === "none") {
    throw new Error(`Lane ${lane.id} has an engine but was reported unsupplied.`);
  }
}

// The cadence loop must actually move the due date.
try {
  const before = JSON.parse(fs.readFileSync(REGISTRY, "utf8")).find((s) => s.id === "cosmos");
  const stamped = run(REVIEW, ["cosmos", "2026-01-01T00:00:00.000Z"]);
  if (stamped.status !== 0) throw new Error(`sources:review failed:\n${stamped.stderr}`);

  const after = JSON.parse(fs.readFileSync(REGISTRY, "utf8")).find((s) => s.id === "cosmos");
  if (after.lastReviewedAt !== "2026-01-01T00:00:00.000Z") {
    throw new Error("sources:review did not stamp lastReviewedAt.");
  }
  if (after.lastReviewedAt === before.lastReviewedAt) {
    throw new Error("sources:review left lastReviewedAt unchanged.");
  }

  run(BUILDER);
  const swept = JSON.parse(fs.readFileSync(REPORT, "utf8"));
  const cosmos = swept.sources.find((s) => s.id === "cosmos");
  if (!cosmos.dueAt) throw new Error("A reviewed source must expose a dueAt.");
  // Derived from the registry, not hardcoded, so tuning a cadence does not break the test.
  const expectedDue = new Date(Date.parse("2026-01-01T00:00:00.000Z") + after.cadenceDays * 86400000).toISOString();
  if (cosmos.dueAt !== expectedDue) {
    throw new Error(`Expected cosmos due ${expectedDue} at ${after.cadenceDays}d cadence, got ${cosmos.dueAt}`);
  }

  const unknown = run(REVIEW, ["not-a-source"]);
  if (unknown.status === 0) throw new Error("sources:review must reject an unknown source id.");
} finally {
  fs.writeFileSync(REGISTRY, original);
  run(BUILDER);
}

console.log("PASS: interest sources smoke test passed.");
