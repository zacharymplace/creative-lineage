import fs from "node:fs";

const path = "database-growth/ledger.schema.json";
const allowedDomains = new Set(["film", "music", "book", "game", "place", "visual-culture", "physical-build", "other"]);
const allowedStatuses = new Set(["seed", "active", "hold", "done"]);
const allowedGrowthTypes = new Set(["curation", "import", "profile-signal", "outcome-feedback", "manual-research"]);

if (!fs.existsSync(path)) {
  throw new Error(`Missing database growth ledger: ${path}`);
}

const ledger = JSON.parse(fs.readFileSync(path, "utf8"));
const entries = Array.isArray(ledger.entries) ? ledger.entries : [];

if (typeof ledger.version !== "string") throw new Error("ledger.version must be a string.");
if (entries.length === 0) throw new Error("database growth ledger must contain at least one entry.");

const ids = new Set();

for (const entry of entries) {
  if (!entry.id || typeof entry.id !== "string") throw new Error("entry.id is required.");
  if (ids.has(entry.id)) throw new Error(`duplicate entry id: ${entry.id}`);
  ids.add(entry.id);

  if (!entry.createdAt || Number.isNaN(new Date(entry.createdAt).getTime())) {
    throw new Error(`entry ${entry.id} has invalid createdAt.`);
  }

  if (!allowedDomains.has(entry.domain)) throw new Error(`entry ${entry.id} has invalid domain: ${entry.domain}`);
  if (!allowedStatuses.has(entry.status)) throw new Error(`entry ${entry.id} has invalid status: ${entry.status}`);
  if (!allowedGrowthTypes.has(entry.growthType)) throw new Error(`entry ${entry.id} has invalid growthType: ${entry.growthType}`);
  if (!Number.isInteger(entry.priority) || entry.priority < 1 || entry.priority > 10) {
    throw new Error(`entry ${entry.id} priority must be an integer from 1 to 10.`);
  }
  if (!entry.target || typeof entry.target !== "string") throw new Error(`entry ${entry.id} target is required.`);
  if (!entry.nextAction || typeof entry.nextAction !== "string") throw new Error(`entry ${entry.id} nextAction is required.`);
}

console.log(JSON.stringify({
  ok: true,
  ledger: path,
  entries: entries.length,
  active: entries.filter((entry) => entry.status === "active").length
}, null, 2));
