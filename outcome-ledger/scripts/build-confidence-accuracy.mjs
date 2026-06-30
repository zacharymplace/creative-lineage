import fs from "node:fs";

const predictionsPath = "outcome-ledger/data/predictions.json";
const jsonPath = "outcome-ledger/reports/confidence-accuracy.json";
const mdPath = "outcome-ledger/reports/confidence-accuracy.md";

const predictions = JSON.parse(fs.readFileSync(predictionsPath, "utf8"));

const resolved = predictions.filter((entry) => entry.actualRating !== null);

function bucketForConfidence(confidence) {
  if (confidence >= 0.75) return "high";
  if (confidence >= 0.5) return "medium";
  return "low";
}

function round(value) {
  return Number(value.toFixed(3));
}

const buckets = {
  high: { predictions: 0, meanError: 0, meanConfidence: 0, overconfident: 0 },
  medium: { predictions: 0, meanError: 0, meanConfidence: 0, overconfident: 0 },
  low: { predictions: 0, meanError: 0, meanConfidence: 0, overconfident: 0 }
};

const rows = resolved.map((entry) => {
  const error = Math.abs(entry.actualRating - entry.predictedRating);
  const confidence = entry.predictedConfidence ?? 0;
  const bucket = bucketForConfidence(confidence);
  const overconfident = confidence >= 0.75 && error >= 0.75;

  buckets[bucket].predictions += 1;
  buckets[bucket].meanError += error;
  buckets[bucket].meanConfidence += confidence;

  if (overconfident) {
    buckets[bucket].overconfident += 1;
  }

  return {
    id: entry.id,
    domain: entry.domain,
    itemId: entry.itemId,
    title: entry.title,
    predictedRating: entry.predictedRating,
    actualRating: entry.actualRating,
    predictedConfidence: confidence,
    confidenceBucket: bucket,
    error: round(error),
    overconfident
  };
});

for (const bucket of Object.values(buckets)) {
  if (bucket.predictions > 0) {
    bucket.meanError = round(bucket.meanError / bucket.predictions);
    bucket.meanConfidence = round(bucket.meanConfidence / bucket.predictions);
  }
}

const highConfidenceWrong = rows
  .filter((row) => row.overconfident)
  .sort((a, b) => b.error - a.error);

const warnings = [];

if (highConfidenceWrong.length > 0) {
  warnings.push(`${highConfidenceWrong.length} high-confidence prediction(s) missed by at least 0.75.`);
}

for (const [bucketName, bucket] of Object.entries(buckets)) {
  if (bucket.predictions >= 2 && bucket.meanError >= 0.75) {
    warnings.push(`${bucketName} confidence bucket has high mean error (${bucket.meanError}).`);
  }
}

const recommendation = warnings.length === 0
  ? "Confidence accuracy is acceptable for the current sample."
  : "Lower confidence or improve signal weighting before trusting high-confidence predictions.";

const report = {
  ok: true,
  generatedAt: new Date().toISOString(),
  resolved: resolved.length,
  buckets,
  highConfidenceWrong,
  warnings,
  recommendation,
  rows
};

const lines = [];

lines.push("# Outcome Confidence Accuracy");
lines.push("");
lines.push(`- Resolved outcomes: **${resolved.length}**`);
lines.push(`- High-confidence misses: **${highConfidenceWrong.length}**`);
lines.push(`- Recommendation: ${recommendation}`);
lines.push("");

lines.push("## Buckets");
lines.push("");

for (const [bucketName, bucket] of Object.entries(buckets)) {
  lines.push(
    `- **${bucketName}** — predictions ${bucket.predictions}, mean confidence ${bucket.meanConfidence}, mean error ${bucket.meanError}, overconfident ${bucket.overconfident}`
  );
}

lines.push("");
lines.push("## High-confidence misses");
lines.push("");

if (highConfidenceWrong.length === 0) {
  lines.push("- None.");
} else {
  for (const row of highConfidenceWrong) {
    lines.push(`- **${row.title}** (${row.domain}) — predicted ${row.predictedRating}, actual ${row.actualRating}, confidence ${row.predictedConfidence}, error ${row.error}`);
  }
}

lines.push("");
lines.push("## Warnings");
lines.push("");

if (warnings.length === 0) {
  lines.push("- None.");
} else {
  for (const warning of warnings) {
    lines.push(`- ${warning}`);
  }
}

fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(mdPath, lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  resolved: report.resolved,
  highConfidenceWrong: highConfidenceWrong.length,
  warnings: warnings.length,
  report: mdPath,
  json: jsonPath
}, null, 2));
