import fs from "node:fs";

const SCHEMA_PATH = "interest-lanes/schemas/interest-lane.schema.json";
const REGISTRY_PATH = "interest-lanes/data/registry.json";

const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, "utf8"));
const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));

if (!Array.isArray(registry)) {
  throw new Error(`${REGISTRY_PATH} must be an array of interest lanes.`);
}

const allowed = new Set(Object.keys(schema.properties));
const statuses = schema.properties.status.enum;
const externalTypes = schema.properties.externalSystem.properties.type.enum;
const idPattern = new RegExp(schema.properties.id.pattern);

const errors = [];
const seen = new Set();

for (const [index, lane] of registry.entries()) {
  const label = lane?.id ?? `#${index}`;
  const fail = (message) => errors.push(`${label}: ${message}`);

  if (lane === null || typeof lane !== "object" || Array.isArray(lane)) {
    fail("lane must be an object.");
    continue;
  }

  for (const key of schema.required) {
    if (!(key in lane)) fail(`missing required field "${key}".`);
  }

  for (const key of Object.keys(lane)) {
    if (!allowed.has(key)) fail(`unknown field "${key}" (additionalProperties is false).`);
  }

  if (typeof lane.id !== "string" || !idPattern.test(lane.id)) {
    fail(`id must match ${schema.properties.id.pattern}.`);
  } else if (seen.has(lane.id)) {
    fail("duplicate lane id.");
  } else {
    seen.add(lane.id);
  }

  if (typeof lane.name !== "string" || lane.name.length === 0) fail("name must be a non-empty string.");
  if (typeof lane.purpose !== "string" || lane.purpose.length === 0) fail("purpose must be a non-empty string.");
  if (typeof lane.nextAction !== "string" || lane.nextAction.length === 0) fail("nextAction must be a non-empty string.");

  if (!statuses.includes(lane.status)) {
    fail(`status ${JSON.stringify(lane.status)} is not one of ${statuses.join(" | ")}.`);
  }

  for (const key of ["inputs", "outputs"]) {
    if (!Array.isArray(lane[key]) || lane[key].some((entry) => typeof entry !== "string")) {
      fail(`${key} must be an array of strings.`);
    }
  }

  if ("report" in lane && lane.report !== null && typeof lane.report !== "string") {
    fail("report must be a string path or null.");
  }

  if (lane.report && !fs.existsSync(lane.report)) {
    fail(`report path does not exist: ${lane.report}`);
  }

  if (lane.status === "external-active" && !lane.externalSystem) {
    fail('status "external-active" requires an externalSystem block.');
  }

  if ("externalSystem" in lane) {
    const ext = lane.externalSystem;
    if (ext === null || typeof ext !== "object" || Array.isArray(ext)) {
      fail("externalSystem must be an object.");
    } else {
      for (const key of schema.properties.externalSystem.required) {
        if (!(key in ext)) fail(`externalSystem missing required field "${key}".`);
      }
      for (const key of Object.keys(ext)) {
        if (!(key in schema.properties.externalSystem.properties)) {
          fail(`externalSystem has unknown field "${key}".`);
        }
      }
      if (ext.type !== undefined && !externalTypes.includes(ext.type)) {
        fail(`externalSystem.type ${JSON.stringify(ext.type)} is not one of ${externalTypes.join(" | ")}.`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`FAIL: ${errors.length} interest lane validation error(s).`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  registry: REGISTRY_PATH,
  schema: SCHEMA_PATH,
  lanes: registry.length,
  byStatus: registry.reduce((acc, lane) => {
    acc[lane.status] = (acc[lane.status] ?? 0) + 1;
    return acc;
  }, {}),
  external: registry.filter((lane) => lane.externalSystem).map((lane) => ({
    lane: lane.id,
    system: lane.externalSystem.name,
    type: lane.externalSystem.type
  }))
}, null, 2));
