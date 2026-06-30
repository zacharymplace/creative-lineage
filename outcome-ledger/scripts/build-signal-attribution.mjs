import fs from "node:fs";

const predictions = JSON.parse(
  fs.readFileSync("outcome-ledger/data/predictions.json", "utf8")
);

function signalKey(signal) {
  if (!signal) return null;

  const category = signal.category ?? signal.role ?? "signal";
  const value = signal.value ?? signal.name ?? signal.title ?? null;

  if (!value) return null;

  return `${category}:${value}`;
}

function signedLabel(value) {
  if (value > 0.15) return "helped";
  if (value < -0.15) return "hurt";
  return "neutral";
}

const resolved = predictions.filter((entry) => entry.actualRating !== null);

const signalMap = new Map();

for (const prediction of resolved) {
  const bias = prediction.actualRating - prediction.predictedRating;
  const absError = Math.abs(bias);
  const reasoning = prediction.reasoning ?? [];

  for (const signal of reasoning) {
    const key = signalKey(signal);
    if (!key) continue;

    const existing = signalMap.get(key) ?? {
      key,
      category: signal.category ?? signal.role ?? "signal",
      value: signal.value ?? signal.name ?? signal.title,
      observations: 0,
      domains: {},
      totalBias: 0,
      totalError: 0,
      examples: []
    };

    existing.observations += 1;
    existing.totalBias += bias;
    existing.totalError += absError;
    existing.domains[prediction.domain] = (existing.domains[prediction.domain] ?? 0) + 1;
    existing.examples.push({
      domain: prediction.domain,
      itemId: prediction.itemId,
      title: prediction.title,
      predictedRating: prediction.predictedRating,
      actualRating: prediction.actualRating,
      bias,
      error: absError
    });

    signalMap.set(key, existing);
  }
}

const signals = [...signalMap.values()]
  .map((entry) => {
    const meanBias = entry.observations ? entry.totalBias / entry.observations : 0;
    const meanError = entry.observations ? entry.totalError / entry.observations : 0;

    return {
      key: entry.key,
      category: entry.category,
      value: entry.value,
      observations: entry.observations,
      domains: entry.domains,
      meanBias: Math.round(meanBias * 100) / 100,
      meanError: Math.round(meanError * 100) / 100,
      attribution: signedLabel(meanBias),
      confidence: entry.observations >= 3 ? "usable" : "low-sample",
      examples: entry.examples.slice(-5)
    };
  })
  .sort((a, b) => {
    if (b.observations !== a.observations) return b.observations - a.observations;
    return Math.abs(b.meanBias) - Math.abs(a.meanBias);
  });

const helped = signals.filter((entry) => entry.attribution === "helped");
const hurt = signals.filter((entry) => entry.attribution === "hurt");
const neutral = signals.filter((entry) => entry.attribution === "neutral");

const report = {
  ok: true,
  resolved: resolved.length,
  signals: signals.length,
  buckets: {
    helped: helped.length,
    hurt: hurt.length,
    neutral: neutral.length
  },
  signalAttributions: signals
};

const lines = [];
lines.push("# Outcome Signal Attribution");
lines.push("");
lines.push(`- Resolved outcomes: **${report.resolved}**`);
lines.push(`- Signals attributed: **${report.signals}**`);
lines.push(`- Helped: **${helped.length}**`);
lines.push(`- Hurt: **${hurt.length}**`);
lines.push(`- Neutral: **${neutral.length}**`);
lines.push("");
lines.push("## Helped");
lines.push("");

for (const entry of helped.slice(0, 10)) {
  lines.push(`- **${entry.key}** — observations ${entry.observations}, mean bias ${entry.meanBias}, mean error ${entry.meanError}, confidence ${entry.confidence}`);
}

if (!helped.length) lines.push("- None yet.");

lines.push("");
lines.push("## Hurt");
lines.push("");

for (const entry of hurt.slice(0, 10)) {
  lines.push(`- **${entry.key}** — observations ${entry.observations}, mean bias ${entry.meanBias}, mean error ${entry.meanError}, confidence ${entry.confidence}`);
}

if (!hurt.length) lines.push("- None yet.");

lines.push("");
lines.push("## Neutral");
lines.push("");

for (const entry of neutral.slice(0, 10)) {
  lines.push(`- **${entry.key}** — observations ${entry.observations}, mean bias ${entry.meanBias}, mean error ${entry.meanError}, confidence ${entry.confidence}`);
}

if (!neutral.length) lines.push("- None yet.");

fs.writeFileSync(
  "outcome-ledger/reports/signal-attribution.json",
  JSON.stringify(report, null, 2) + "\n"
);

fs.writeFileSync(
  "outcome-ledger/reports/signal-attribution.md",
  lines.join("\n") + "\n"
);

console.log(JSON.stringify({
  ok: true,
  resolved: report.resolved,
  signals: report.signals,
  report: "outcome-ledger/reports/signal-attribution.md",
  json: "outcome-ledger/reports/signal-attribution.json"
}, null, 2));
