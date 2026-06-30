import fs from "node:fs";

const predictionsPath = "outcome-ledger/data/predictions.json";
const jsonPath = "outcome-ledger/reports/stale-predictions.json";
const mdPath = "outcome-ledger/reports/stale-predictions.md";

const staleDays = Number.parseInt(process.argv[2] ?? "14", 10);

if (!Number.isFinite(staleDays) || staleDays < 0) {
  throw new Error("Stale day threshold must be a non-negative number.");
}

const now = new Date();
const predictions = JSON.parse(fs.readFileSync(predictionsPath, "utf8"));

function ageDays(predictedAt) {
  if (!predictedAt) return null;

  const date = new Date(predictedAt);

  if (Number.isNaN(date.getTime())) return null;

  return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
}

const unresolved = predictions
  .filter((entry) => entry.actualRating === null)
  .map((entry) => ({
    id: entry.id,
    domain: entry.domain,
    itemId: entry.itemId,
    title: entry.title,
    year: entry.year ?? null,
    predictedRating: entry.predictedRating,
    predictedConfidence: entry.predictedConfidence,
    predictedAt: entry.predictedAt ?? null,
    ageDays: ageDays(entry.predictedAt)
  }))
  .sort((a, b) => {
    const aAge = a.ageDays ?? -1;
    const bAge = b.ageDays ?? -1;
    return bAge - aAge || a.domain.localeCompare(b.domain) || a.title.localeCompare(b.title);
  });

const stale = unresolved.filter((entry) => entry.ageDays !== null && entry.ageDays >= staleDays);
const undated = unresolved.filter((entry) => entry.ageDays === null);

const byDomain = unresolved.reduce((acc, entry) => {
  acc[entry.domain] ??= {
    unresolved: 0,
    stale: 0,
    undated: 0
  };

  acc[entry.domain].unresolved += 1;

  if (entry.ageDays === null) {
    acc[entry.domain].undated += 1;
  } else if (entry.ageDays >= staleDays) {
    acc[entry.domain].stale += 1;
  }

  return acc;
}, {});

const report = {
  ok: true,
  generatedAt: now.toISOString(),
  staleDays,
  unresolved: unresolved.length,
  stale: stale.length,
  undated: undated.length,
  byDomain,
  nextToResolve: unresolved[0] ?? null,
  stalePredictions: stale,
  undatedPredictions: undated
};

const lines = [];

lines.push("# Outcome Stale Predictions");
lines.push("");
lines.push(`- Stale threshold: **${staleDays} day(s)**`);
lines.push(`- Unresolved predictions: **${report.unresolved}**`);
lines.push(`- Stale predictions: **${report.stale}**`);
lines.push(`- Undated predictions: **${report.undated}**`);
lines.push("");

lines.push("## By domain");
lines.push("");

for (const [domain, summary] of Object.entries(byDomain).sort(([a], [b]) => a.localeCompare(b))) {
  lines.push(`- **${domain}** — unresolved ${summary.unresolved}, stale ${summary.stale}, undated ${summary.undated}`);
}

if (Object.keys(byDomain).length === 0) {
  lines.push("- No unresolved predictions.");
}

lines.push("");
lines.push("## Stale queue");
lines.push("");

if (stale.length === 0) {
  lines.push("- No stale predictions.");
} else {
  for (const entry of stale) {
    lines.push(`- **${entry.title}** (${entry.domain}) — ${entry.ageDays} day(s) old, predicted ${entry.predictedRating}`);
  }
}

lines.push("");
lines.push("## Undated queue");
lines.push("");

if (undated.length === 0) {
  lines.push("- No undated predictions.");
} else {
  for (const entry of undated) {
    lines.push(`- **${entry.title}** (${entry.domain}) — missing predictedAt`);
  }
}

fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(mdPath, lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  staleDays,
  unresolved: report.unresolved,
  stale: report.stale,
  undated: report.undated,
  report: mdPath,
  json: jsonPath
}, null, 2));
