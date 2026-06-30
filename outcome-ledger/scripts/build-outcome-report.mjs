import fs from "node:fs";

const predictions = JSON.parse(fs.readFileSync("outcome-ledger/data/predictions.json", "utf8"));
const resolved = predictions.filter((entry) => Number.isFinite(entry.actualRating));

const meanError = resolved.length > 0
  ? Math.round((resolved.reduce((sum, entry) => sum + entry.error, 0) / resolved.length) * 10) / 10
  : null;

const report = {
  ok: true,
  predictions: predictions.length,
  resolved: resolved.length,
  unresolved: predictions.length - resolved.length,
  meanError,
  latestPrediction: predictions.at(-1) ?? null,
  resolvedPredictions: resolved
};

const lines = [
  "# Outcome Ledger Report",
  "",
  `- Predictions: **${report.predictions}**`,
  `- Resolved: **${report.resolved}**`,
  `- Unresolved: **${report.unresolved}**`,
  `- Mean prediction error: **${report.meanError ?? "n/a"}**`,
  "",
  "## Latest prediction",
  ""
];

if (report.latestPrediction) {
  lines.push(`- Domain: **${report.latestPrediction.domain}**`);
  lines.push(`- Item: **${report.latestPrediction.title} (${report.latestPrediction.year})**`);
  lines.push(`- Predicted rating: **${report.latestPrediction.predictedRating}/5**`);
  lines.push(`- Predicted confidence: **${report.latestPrediction.predictedConfidence}**`);
  lines.push(`- Actual rating: **${report.latestPrediction.actualRating ?? "unresolved"}**`);
} else {
  lines.push("No predictions yet.");
}

lines.push("");
lines.push("## Resolved predictions");
lines.push("");

if ((report.resolvedPredictions ?? []).length === 0) {
  lines.push("No resolved predictions yet.");
} else {
  for (const entry of report.resolvedPredictions ?? []) {
    lines.push(`- **${entry.title}** — predicted ${entry.predictedRating}/5, actual ${entry.actualRating}/5, error ${entry.error}, surprise ${entry.surprise}`);
  }
}

fs.writeFileSync("outcome-ledger/reports/outcome-report.json", JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync("outcome-ledger/reports/outcome-report.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  predictions: report.predictions,
  resolved: report.resolved,
  report: "outcome-ledger/reports/outcome-report.md",
  json: "outcome-ledger/reports/outcome-report.json"
}, null, 2));
