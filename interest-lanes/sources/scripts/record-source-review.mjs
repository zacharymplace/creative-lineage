import fs from "node:fs";

// Closes the cadence loop: stamps a source as swept so its next due date moves.
// Usage: npm run sources:review -- cosmos [ISO-date]

const REGISTRY = "interest-lanes/sources/data/registry.json";
const [, , sourceId, explicitDate] = process.argv;

if (!sourceId) {
  console.error("Usage: npm run sources:review -- <source-id> [ISO-date]");
  process.exit(1);
}

const sources = JSON.parse(fs.readFileSync(REGISTRY, "utf8"));
const source = sources.find((entry) => entry.id === sourceId);

if (!source) {
  console.error(`Unknown source "${sourceId}". Known: ${sources.map((entry) => entry.id).join(", ")}`);
  process.exit(1);
}

const reviewedAt = explicitDate ?? new Date().toISOString();
if (Number.isNaN(Date.parse(reviewedAt))) {
  console.error(`Invalid date: ${reviewedAt}`);
  process.exit(1);
}

const previous = source.lastReviewedAt;
source.lastReviewedAt = reviewedAt;

fs.writeFileSync(REGISTRY, JSON.stringify(sources, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  source: source.id,
  previousReview: previous,
  lastReviewedAt: source.lastReviewedAt,
  nextDueAt: new Date(Date.parse(reviewedAt) + source.cadenceDays * 86400000).toISOString(),
  note: "Run npm run sources:status to refresh the sweep queue."
}, null, 2));
