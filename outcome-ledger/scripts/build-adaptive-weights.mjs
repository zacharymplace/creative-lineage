import fs from "node:fs";

const predictions = JSON.parse(
  fs.readFileSync("outcome-ledger/data/predictions.json", "utf8")
);

const resolved = predictions.filter((entry) => Number.isFinite(entry.actualRating));

function signalKey(signal) {
  if (!signal) return null;

  const category = signal.category ?? signal.role ?? "signal";
  const value = signal.value ?? signal.name ?? signal.title ?? null;

  if (!value) return null;

  return `${category}:${value}`;
}

function emptyWeight(key) {
  return {
    key,
    observations: 0,
    totalError: 0,
    meanError: null,
    totalBias: 0,
    meanBias: null,
    adjustment: 0,
    confidence: "insufficient-data"
  };
}

const weights = new Map();

for (const prediction of resolved) {
  const actual = prediction.actualRating;
  const predicted = prediction.predictedRating;
  const error = Math.abs(actual - predicted);
  const bias = actual - predicted;

  for (const signal of prediction.reasoning ?? []) {
    const key = signalKey(signal);
    if (!key) continue;

    const current = weights.get(key) ?? emptyWeight(key);
    current.observations += 1;
    current.totalError += error;
    current.totalBias += bias;
    weights.set(key, current);
  }
}

const adaptiveWeights = [...weights.values()]
  .map((entry) => {
    const meanError = entry.totalError / entry.observations;
    const meanBias = entry.totalBias / entry.observations;

    return {
      key: entry.key,
      observations: entry.observations,
      meanError: Math.round(meanError * 100) / 100,
      meanBias: Math.round(meanBias * 100) / 100,
      adjustment: Math.round(meanBias * 100) / 100,
      confidence: entry.observations >= 3 ? "ready" : "low-sample"
    };
  })
  .sort((a, b) => b.observations - a.observations || Math.abs(b.adjustment) - Math.abs(a.adjustment));

const report = {
  ok: true,
  resolved: resolved.length,
  signalWeights: adaptiveWeights
};

const lines = [
  "# Outcome Adaptive Weights",
  "",
  `- Resolved outcomes: **${resolved.length}**`,
  `- Signals tracked: **${adaptiveWeights.length}**`,
  "",
  "## Signal weights",
  ""
];

if (adaptiveWeights.length === 0) {
  lines.push("No resolved signal weights yet.");
} else {
  for (const weight of adaptiveWeights) {
    lines.push(`- **${weight.key}** — observations ${weight.observations}, mean error ${weight.meanError}, mean bias ${weight.meanBias}, adjustment ${weight.adjustment}, confidence ${weight.confidence}`);
  }
}

fs.writeFileSync(
  "outcome-ledger/reports/adaptive-weights.json",
  JSON.stringify(report, null, 2) + "\n"
);

fs.writeFileSync(
  "outcome-ledger/reports/adaptive-weights.md",
  lines.join("\n") + "\n"
);

console.log(JSON.stringify({
  ok: true,
  resolved: report.resolved,
  signalWeights: report.signalWeights.length,
  report: "outcome-ledger/reports/adaptive-weights.md",
  json: "outcome-ledger/reports/adaptive-weights.json"
}, null, 2));
