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

const sources = Object.fromEntries(inputs.map(([name, path]) => [
  name,
  { path, present: fs.existsSync(path) }
]));

const loaded = Object.fromEntries(
  inputs.map(([name, path]) => [name, readJson(path)])
);

const blockers = [];

for (const [name, source] of Object.entries(sources)) {
  if (!source.present) blockers.push(`Missing ${name} report.`);
}

if (!loaded.calibration?.calibrationReady) blockers.push("calibration not ready");
if ((loaded.stalePredictions?.stale ?? 0) > 0) blockers.push("stale predictions");
if ((loaded.stalePredictions?.undated ?? 0) > 0) blockers.push("undated predictions");
if ((loaded.domainBalance?.warnings?.length ?? 0) > 0) blockers.push("domain imbalance");
if ((loaded.confidenceAccuracy?.warnings?.length ?? 0) > 0) blockers.push("confidence warnings");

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

const nextActions = blockers.length
  ? ["Restore missing source reports before trusting the dashboard."]
  : ["Continue resolving the oldest unresolved outcome and keep calibration fresh."];

const report = {
  ok: true,
  generatedAt: new Date().toISOString(),
  status: blockers.length === 0 ? "ready" : "attention",
  blockers,
  summary,
  nextActions,
  sources
};

const lines = [
  "# Outcome Dashboard Index",
  "",
  `- Status: **${report.status}**`,
  `- Predictions: **${summary.predictions}**`,
  `- Resolved: **${summary.resolved}**`,
  `- Unresolved: **${summary.unresolved ?? "unknown"}**`,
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
  `- Adaptive weighted signals: **${summary.adaptiveSignals}**`,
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
  status: report.status,
  blockers: blockers.length,
  predictions: summary.predictions,
  resolved: summary.resolved,
  report: mdPath,
  json: jsonPath
}, null, 2));
