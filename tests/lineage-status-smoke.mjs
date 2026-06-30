import { execFileSync } from "node:child_process";

const raw = execFileSync("node", ["scripts/show-lineage-status.mjs", "--json"], {
  encoding: "utf8"
});

const status = JSON.parse(raw);

if (!status.ok) {
  throw new Error("Expected lineage status to return ok.");
}

for (const key of ["films", "ratings", "questionnaireResponses", "recommendations", "watchlistCandidates"]) {
  if (!Number.isFinite(status.counts?.[key])) {
    throw new Error(`Expected numeric count for ${key}.`);
  }
}

if (!status.nextWatch?.filmId || !status.nextWatch?.title) {
  throw new Error("Expected lineage status to include nextWatch.");
}

if (!Array.isArray(status.imports) || status.imports.length === 0) {
  throw new Error("Expected lineage status to include import adapters.");
}

for (const key of ["promoteUnpromote", "intake", "letterboxdApply", "questionnaireBoost", "lineageNext"]) {
  if (status.guardCoverage?.[key] !== true) {
    throw new Error(`Expected guard coverage for ${key}.`);
  }
}

console.log("PASS: lineage status smoke test passed.");
