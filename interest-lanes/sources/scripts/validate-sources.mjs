import fs from "node:fs";

const SCHEMA_PATH = "interest-lanes/schemas/source.schema.json";
const SOURCES_PATH = "interest-lanes/sources/data/registry.json";
const LANES_PATH = "interest-lanes/data/registry.json";

const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, "utf8"));
const sources = JSON.parse(fs.readFileSync(SOURCES_PATH, "utf8"));
const lanes = JSON.parse(fs.readFileSync(LANES_PATH, "utf8"));

if (!Array.isArray(sources)) {
  throw new Error(`${SOURCES_PATH} must be an array of sources.`);
}

const allowed = new Set(Object.keys(schema.properties));
const roles = schema.properties.role.enum;
const statuses = schema.properties.status.enum;
const idPattern = new RegExp(schema.properties.id.pattern);
const domainProps = schema.properties.domains.items;

const laneIds = new Set(lanes.map((lane) => lane.id));
const sourceIds = new Set(sources.map((source) => source.id));

const errors = [];
const seen = new Set();

for (const [index, source] of sources.entries()) {
  const label = source?.id ?? `#${index}`;
  const fail = (message) => errors.push(`${label}: ${message}`);

  if (source === null || typeof source !== "object" || Array.isArray(source)) {
    fail("source must be an object.");
    continue;
  }

  for (const key of schema.required) {
    if (!(key in source)) fail(`missing required field "${key}".`);
  }
  for (const key of Object.keys(source)) {
    if (!allowed.has(key)) fail(`unknown field "${key}" (additionalProperties is false).`);
  }

  if (typeof source.id !== "string" || !idPattern.test(source.id)) {
    fail(`id must match ${schema.properties.id.pattern}.`);
  } else if (seen.has(source.id)) {
    fail("duplicate source id.");
  } else {
    seen.add(source.id);
  }

  for (const key of ["name", "system", "captureRule"]) {
    if (typeof source[key] !== "string" || source[key].length === 0) {
      fail(`${key} must be a non-empty string.`);
    }
  }

  if (!roles.includes(source.role)) fail(`role ${JSON.stringify(source.role)} is not one of ${roles.join(" | ")}.`);
  if (!statuses.includes(source.status)) fail(`status ${JSON.stringify(source.status)} is not one of ${statuses.join(" | ")}.`);

  if (!Array.isArray(source.promotionCriteria) || source.promotionCriteria.length === 0
      || source.promotionCriteria.some((entry) => typeof entry !== "string" || entry.length === 0)) {
    fail("promotionCriteria must be a non-empty array of non-empty strings.");
  }

  if (!Number.isInteger(source.cadenceDays) || source.cadenceDays < 1) {
    fail("cadenceDays must be a positive integer.");
  }

  if (source.lastReviewedAt !== null) {
    if (typeof source.lastReviewedAt !== "string" || Number.isNaN(Date.parse(source.lastReviewedAt))) {
      fail("lastReviewedAt must be an ISO date string or null.");
    }
  }

  // Only canonical may be terminal. Capture and authored material that promotes
  // nowhere is a dead end: it accumulates and never reaches a lane.
  if (source.role !== "canonical" && !source.promotesTo) {
    fail(`role "${source.role}" requires a promotesTo target; material that promotes nowhere is a dead end.`);
  }
  if (source.promotesTo !== null && source.promotesTo !== undefined) {
    if (!sourceIds.has(source.promotesTo) && !laneIds.has(source.promotesTo)) {
      fail(`promotesTo "${source.promotesTo}" matches no source id and no lane id.`);
    }
    if (source.promotesTo === source.id) fail("promotesTo cannot reference itself.");
  }

  if (!Array.isArray(source.domains)) {
    fail("domains must be an array.");
    continue;
  }

  const domainIds = new Set();
  for (const domain of source.domains) {
    if (domain === null || typeof domain !== "object" || Array.isArray(domain)) {
      fail("domain must be an object.");
      continue;
    }
    for (const key of domainProps.required) {
      if (!(key in domain)) fail(`domain missing required field "${key}".`);
    }
    for (const key of Object.keys(domain)) {
      if (!(key in domainProps.properties)) fail(`domain "${domain.id}" has unknown field "${key}".`);
    }
    if (typeof domain.id !== "string" || !idPattern.test(domain.id)) {
      fail(`domain id ${JSON.stringify(domain.id)} must match ${schema.properties.id.pattern}.`);
    } else if (domainIds.has(domain.id)) {
      fail(`duplicate domain id "${domain.id}".`);
    } else {
      domainIds.add(domain.id);
    }
    if (!Array.isArray(domain.feeds)) {
      fail(`domain "${domain.id}" feeds must be an array.`);
      continue;
    }
    for (const laneId of domain.feeds) {
      if (!laneIds.has(laneId)) {
        fail(`domain "${domain.id}" feeds unknown lane "${laneId}".`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`FAIL: ${errors.length} source validation error(s).`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const domains = sources.flatMap((source) => source.domains);

console.log(JSON.stringify({
  ok: true,
  registry: SOURCES_PATH,
  schema: SCHEMA_PATH,
  sources: sources.length,
  byRole: sources.reduce((acc, source) => {
    acc[source.role] = (acc[source.role] ?? 0) + 1;
    return acc;
  }, {}),
  domains: domains.length,
  unmappedDomains: domains.filter((domain) => domain.feeds.length === 0).length
}, null, 2));
