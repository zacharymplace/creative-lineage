import fs from "node:fs";
import { spawnSync } from "node:child_process";

const SCHEMA_PATH = "interest-lanes/schemas/interest-lane.schema.json";
const VALIDATOR = "interest-lanes/scripts/validate-interest-lanes.mjs";

if (!fs.existsSync(VALIDATOR)) {
  throw new Error(`Missing interest lane validator: ${VALIDATOR}`);
}

const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, "utf8"));

if (!schema.properties.status.enum.includes("external-active")) {
  throw new Error('Schema must allow the "external-active" status.');
}

if (!schema.properties.externalSystem) {
  throw new Error("Schema must declare the externalSystem block.");
}

if (!("report" in schema.properties)) {
  throw new Error("Schema must declare the report field.");
}

// The registry must satisfy its own schema.
const pass = spawnSync(process.execPath, [VALIDATOR], { encoding: "utf8" });
if (pass.status !== 0) {
  throw new Error(`Interest lane registry failed validation:\n${pass.stderr}`);
}

// The gate must actually bite: a lane claiming an external engine without
// declaring one is the exact drift this validator exists to catch.
const registryPath = "interest-lanes/data/registry.json";
const original = fs.readFileSync(registryPath, "utf8");
let caught = false;

try {
  const broken = JSON.parse(original);
  broken.push({
    id: "drift-probe",
    name: "Drift Probe",
    status: "external-active",
    purpose: "Temporary lane used to prove the validator rejects undeclared external systems.",
    inputs: ["probe"],
    outputs: ["probe"],
    nextAction: "Remove this lane."
  });
  fs.writeFileSync(registryPath, `${JSON.stringify(broken, null, 2)}\n`);

  const fail = spawnSync(process.execPath, [VALIDATOR], { encoding: "utf8" });
  caught = fail.status !== 0 && /externalSystem/.test(fail.stderr);
} finally {
  fs.writeFileSync(registryPath, original);
}

if (!caught) {
  throw new Error("Validator did not reject an external-active lane missing externalSystem.");
}

const restored = spawnSync(process.execPath, [VALIDATOR], { encoding: "utf8" });
if (restored.status !== 0) {
  throw new Error(`Registry was not restored cleanly:\n${restored.stderr}`);
}

console.log("PASS: interest lane validate smoke test passed.");
