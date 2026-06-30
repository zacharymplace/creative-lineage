import fs from "node:fs";

const inputs = [
  ["outcome", "outcome-ledger/reports/outcome-report.json"],
  ["calibration", "outcome-ledger/reports/calibration-report.json"],
  ["adaptiveWeights", "outcome-ledger/reports/adaptive-weights.json"],
  ["signalAttribution", "outcome-ledger/reports/signal-attribution.json"],
  ["stalePredictions", "outcome-ledger/reports/stale-predictions.json"],
  ["domainBalance", "outcome-ledger/reports/domain-balance.json"],
  ["confidenceAccuracy", "outcome-ledger/reports/confidence-accuracy.json"]
];

const jsonPath = "outcome-ledger/reports/dashboard-index.json";
const mdPath = "outcome-ledger/reports/dashboard-index.md";

function readJson(path) {
  if (!fs.existsSync(path)) return null;
  return JSON.parse(fs.readFileSync(path, "utf8"));
}

function statusLabel({ calibration, stalePredictions, domainBalance, confidenceAccuracy }) {
  const blockers = [];

  if (!calibration?.calibrationReady) blockers.push("calibration not ready");
  if ((stalePredictions?.stale ?? 0) > 0) blockers.push("stale predictions");
  if ((stalePredictions?.undated ?? 0) > 0) blockers.push("undated predictions");
  if ((domainBalance?.warnings?.length ?? 0) > 0) blockers.push("domain imbalance");
  if ((confidenceAccuracy?.warnings?.length ?? 0) > 0) blockers.push("confidence warnings");

  return {
    status: blockers.length === 0 ? "ready" : "attention",
    blockers
  };
}

  if (!calibration?.calibrationReady) blockers.push("calibration not ready");
  if ((stalePredictions?.stale ?? 0) > 0) blockers.push("stale predictions");
  if ((stalePredictions?.undated ?? 0) > 0) blockers.push("undated predictions");
  if ((domainBalance?.warnings?.length ?? 0) > 0) blockers.push("domain imbalance");
  if ((confidenceAccuracy?.warnings?.length ?? 0) > 0) blockers.push("confidence warnings");

  return {
    status: blockers.length === 0 ? "ready" : "attention",
    blockers
  };
}

const loaded = Object.fromEntries(
  inputs.map(([name, path]) => [name, readJson(path)])
);

const health = statusLabel(loaded);

const summary = {
  predictions: loaded.outcome?.predictions ?? 0,
  resolved: loaded.outcome?.resolved ?? 0,
  unresolved: loaded.stalePredictions?.unresolved ?? null,
  calibrationReady: loaded.calibration?.calibrationReady ?? false,
  stale: loaded.stalePredictions?.stale ?? 0,
  undated: loaded.stalePredictions?.undated ?? 0,
  domainWarnings: loaded.domainBalance?.warnings?.length ?? 0,
  confidenceWarnings: loaded.confidenceAccuracy?.warnings?.length ?? 0,
  highConfidenceWrong: loaded.confidenceAccuracy?.highConfidenceWrong?.length ?? 0,
  attributedSignals: loaded.signalAttribution?.signals ?? 0,
  adaptiveSignals: loaded.adaptiveWeights?.signalWeights?.length ?? 0
};

const nextActions = [];

if (!summary.calibrationReady) {
  nextActions.push("Resolve more real outcomes until calibration is ready.");
}

if (summary.domainWarnings > 0) {
  nextActions.push("Resolve outcomes in weaker domains before trusting broad calibration.");
}

if (summary.stale > 0 || summary.undated > 0) {
  nextActions.push("Review stale or undated unresolved predictions.");
}

if (summary.confidenceWarnings > 0) {
  nextActions.push("Review high-confidence misses before increasing confidence.");
}

if (nextActions.length === 0) {
  nextActions.push("Continue resolving the oldest unresolved outcome and keep calibration fresh.");
}

const report = {
  ok: true,
  generatedAt: new Date().toISOString(),
  status: health.status,
  blockers: health.blockers,
  summary,
  nextActions,
  sources: Object.fromEntries(inputs.map(([name, path]) => [name, { path, present: fs.existsSync(path) }]))
};

const lines = [];

lines.push("# Outcome Dashboard Index");
lines.push("");
lines.push(`- Status: **${report.status}**`);
lines.push(`- Predictions: **${summary.predictions}**`);
lines.push(`- Resolved: **${summary.resolved}**`);
lines.push(`- Unresolved: **${summary.unresolved ?? "unknown"}**`);
lines.push(`- Calibration ready: **${summary.calibrationReady ? "yes" : "no"}**`);
lines.push("");

lines.push("## Health");
lines.push("");
lines.push(`- Stale predictions: **${summary.stale}**`);
lines.push(`- Undated predictions: **${summary.undated}**`);
lines.push(`- Domain warnings: **${summary.domainWarnings}**`);
lines.push(`- Confidence warnings: **${summary.confidenceWarnings}**`);
lines.push(`- High-confidence misses: **${summary.highConfidenceWrong}**`);
lines.push("");

lines.push("## Signal system");
lines.push("");
lines.push(`- Attributed signals: **${summary.attributedSignals}**`);
lines.push(`- Adaptive weighted signals: **${summary.adaptiveSignals}**`);
lines.push("");

lines.push("## Blockers");
lines.push("");
if (report.blockers.length === 0) {
  lines.push("- None.");
} else {
  for (const blocker of report.blockers) {
    lines.push(`- ${blocker}`);
  }
}

lines.push("");
lines.push("## Next actions");
lines.push("");
for (const action of nextActions) {
  lines.push(`- ${action}`);
}

lines.push("");
lines.push("## Source reports");
lines.push("");
for (const [name, { path, present }] of Object.entries(report.sources)) {
  lines.push(`- **${name}** — ${present ? "present" : "missing"} — \`${path}\``);
}

fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(mdPath, lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  status: report.status,
  blockers: report.blockers.length,
  predictions: summary.predictions,
  resolved: summary.resolved,
  report: mdPath,
  json: jsonPath
}, null, 2));
