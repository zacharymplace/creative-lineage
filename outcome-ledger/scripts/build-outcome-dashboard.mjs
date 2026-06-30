import fs from "node:fs";

const jsonPath = "outcome-ledger/reports/dashboard-index.json";
const mdPath = "outcome-ledger/reports/dashboard-index.md";

const sourcePaths = {
  outcome: "outcome-ledger/reports/outcome-report.json",
  calibration: "outcome-ledger/reports/calibration-report.json",
  adaptiveWeights: "outcome-ledger/reports/adaptive-weights.json",
  signalAttribution: "outcome-ledger/reports/signal-attribution.json",
  stalePredictions: "outcome-ledger/reports/stale-predictions.json",
  domainBalance: "outcome-ledger/reports/domain-balance.json",
  confidenceAccuracy: "outcome-ledger/reports/confidence-accuracy.json"
};

function readSource(path) {
  if (!fs.existsSync(path)) return { present: false, data: null };
  return { present: true, data: JSON.parse(fs.readFileSync(path, "utf8")) };
}

const sources = Object.fromEntries(
  Object.entries(sourcePaths).map(([name, path]) => [name, { path, ...readSource(path) }])
);

const blockers = [];
for (const [name, source] of Object.entries(sources)) {
  if (!source.present) blockers.push(`Missing ${name} report.`);
}

const outcome = sources.outcome.data ?? {};
const calibration = sources.calibration.data ?? {};
const stale = sources.stalePredictions.data ?? {};
const domain = sources.domainBalance.data ?? {};
const confidence = sources.confidenceAccuracy.data ?? {};
const attribution = sources.signalAttribution.data ?? {};
const weights = sources.adaptiveWeights.data ?? {};

const summary = {
  predictions: outcome.predictions ?? 0,
  resolved: outcome.resolved ?? 0,
  unresolved: outcome.unresolved ?? 0,
  calibrationReady: calibration.calibrationReady ?? false,
  stale: stale.stale ?? 0,
  undated: stale.undated ?? 0,
  domainWarnings: domain.warnings ?? 0,
  confidenceWarnings: confidence.warnings ?? 0,
  highConfidenceWrong: confidence.highConfidenceWrong ?? 0,
  attributedSignals: attribution.signals ?? 0,
  adaptiveWeightedSignals: weights.signalWeights ?? 0
};

const status = blockers.length > 0 ? "attention" : "ready";

const nextActions = blockers.length
  ? ["Restore missing source reports before trusting the dashboard."]
  : ["Continue resolving the oldest unresolved outcome and keep calibration fresh."];

const report = { ok: true, status, blockers, summary, sources, nextActions };

const lines = [
  "# Outcome Dashboard Index",
  "",
  `- Status: **${status}**`,
  `- Predictions: **${summary.predictions}**`,
  `- Resolved: **${summary.resolved}**`,
  `- Unresolved: **${summary.unresolved}**`,
  `- Calibration ready: **${summary.calibrationReady ? "yes" : "no"}**`,
  "",
  "## Health",
  "",
  `- Stale predictions: **${summary.stale}**`,
  `- Undated predictions: **${summary.undated}**`,
  `- Domain warnings: **${summary.domainWarnings}**`,
  `- Confidence warnings: **${summary.confidenceWarnings}**`,
  `- High-confidence misses: **${summary.highConfidenceWrong}**`,
  "",
  "## Signal system",
  "",
  `- Attributed signals: **${summary.attributedSignals}**`,
  `- Adaptive weighted signals: **${summary.adaptiveWeightedSignals}**`,
  "",
  "## Blockers",
  "",
  ...(blockers.length ? blockers.map((b) => `- ${b}`) : ["- None."]),
  "",
  "## Next actions",
  "",
  ...nextActions.map((action) => `- ${action}`),
  "",
  "## Source reports",
  ""
];

for (const [name, source] of Object.entries(sources)) {
  lines.push(`- **${name}** — ${source.present ? "present" : "missing"} — \`${source.path}\``);
}

fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(mdPath, lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  status,
  blockers: blockers.length,
  predictions: summary.predictions,
  resolved: summary.resolved,
  report: mdPath,
  json: jsonPath
}, null, 2));
