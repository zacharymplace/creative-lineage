import fs from "node:fs";

const predictions = JSON.parse(
  fs.readFileSync("outcome-ledger/data/predictions.json", "utf8")
);

const resolved = predictions.filter((entry) => Number.isFinite(entry.actualRating));
const domains = ["book", "film", "music"];

function round(value) {
  return Math.round(value * 10) / 10;
}

function summarize(entries) {
  const resolvedEntries = entries.filter((entry) => Number.isFinite(entry.actualRating));

  if (resolvedEntries.length === 0) {
    return {
      resolved: 0,
      meanError: null,
      meanBias: null,
      biasDirection: "insufficient-data",
      ratingAdjustment: 0,
      confidenceAdjustment: 0,
      recommendation: "Insufficient resolved outcomes."
    };
  }

  const errors = resolvedEntries.map((entry) =>
    Math.abs(entry.predictedRating - entry.actualRating)
  );

  const biases = resolvedEntries.map((entry) =>
    entry.actualRating - entry.predictedRating
  );

  const meanError = round(errors.reduce((sum, value) => sum + value, 0) / errors.length);
  const meanBias = round(biases.reduce((sum, value) => sum + value, 0) / biases.length);

  const biasDirection = meanBias >= 0.25
    ? "underpredicting"
    : meanBias <= -0.25
      ? "overpredicting"
      : "well-calibrated";

  const ratingAdjustment = biasDirection === "well-calibrated"
    ? 0
    : round(Math.max(-0.5, Math.min(0.5, meanBias)));

  const confidenceAdjustment = meanError <= 0.5
    ? 0.05
    : meanError >= 1.25
      ? -0.1
      : 0;

  const recommendation = biasDirection === "underpredicting"
    ? `Increase future predicted ratings by ${ratingAdjustment}.`
    : biasDirection === "overpredicting"
      ? `Decrease future predicted ratings by ${Math.abs(ratingAdjustment)}.`
      : "Keep future predicted ratings unchanged.";

  return {
    resolved: resolvedEntries.length,
    meanError,
    meanBias,
    biasDirection,
    ratingAdjustment,
    confidenceAdjustment,
    recommendation
  };
}

const byDomain = Object.fromEntries(
  domains.map((domain) => [
    domain,
    summarize(predictions.filter((entry) => entry.domain === domain))
  ])
);

const overall = summarize(predictions);

const report = {
  ok: true,
  resolved: resolved.length,
  calibrationReady: resolved.length >= 3,
  overall,
  domains: byDomain
};

const lines = [
  "# Outcome Calibration Report",
  "",
  `- Resolved outcomes: **${report.resolved}**`,
  `- Calibration ready: **${report.calibrationReady ? "yes" : "no"}**`,
  "",
  "## Overall",
  "",
  `- Mean error: **${overall.meanError ?? "n/a"}**`,
  `- Mean bias: **${overall.meanBias ?? "n/a"}**`,
  `- Bias direction: **${overall.biasDirection}**`,
  `- Rating adjustment: **${overall.ratingAdjustment}**`,
  `- Confidence adjustment: **${overall.confidenceAdjustment}**`,
  `- Recommendation: ${overall.recommendation}`,
  "",
  "## Domains",
  ""
];

for (const [domain, summary] of Object.entries(byDomain)) {
  lines.push(`### ${domain}`);
  lines.push("");
  lines.push(`- Resolved: **${summary.resolved}**`);
  lines.push(`- Mean error: **${summary.meanError ?? "n/a"}**`);
  lines.push(`- Mean bias: **${summary.meanBias ?? "n/a"}**`);
  lines.push(`- Bias direction: **${summary.biasDirection}**`);
  lines.push(`- Rating adjustment: **${summary.ratingAdjustment}**`);
  lines.push(`- Confidence adjustment: **${summary.confidenceAdjustment}**`);
  lines.push(`- Recommendation: ${summary.recommendation}`);
  lines.push("");
}

fs.writeFileSync(
  "outcome-ledger/reports/calibration-report.json",
  JSON.stringify(report, null, 2) + "\n"
);

fs.writeFileSync(
  "outcome-ledger/reports/calibration-report.md",
  lines.join("\n") + "\n"
);

console.log(JSON.stringify({
  ok: true,
  resolved: report.resolved,
  calibrationReady: report.calibrationReady,
  report: "outcome-ledger/reports/calibration-report.md",
  json: "outcome-ledger/reports/calibration-report.json"
}, null, 2));
