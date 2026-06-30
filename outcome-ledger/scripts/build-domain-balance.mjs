import fs from "node:fs";

const predictionsPath = "outcome-ledger/data/predictions.json";
const jsonPath = "outcome-ledger/reports/domain-balance.json";
const mdPath = "outcome-ledger/reports/domain-balance.md";

const predictions = JSON.parse(fs.readFileSync(predictionsPath, "utf8"));

const domains = ["book", "film", "music"];

const summary = Object.fromEntries(
  domains.map((domain) => [
    domain,
    {
      predictions: 0,
      resolved: 0,
      unresolved: 0,
      resolvedShare: 0,
      calibrationEligible: false
    }
  ])
);

for (const entry of predictions) {
  if (!summary[entry.domain]) {
    summary[entry.domain] = {
      predictions: 0,
      resolved: 0,
      unresolved: 0,
      resolvedShare: 0,
      calibrationEligible: false
    };
  }

  summary[entry.domain].predictions += 1;

  if (entry.actualRating === null) {
    summary[entry.domain].unresolved += 1;
  } else {
    summary[entry.domain].resolved += 1;
  }
}

const totalPredictions = predictions.length;
const totalResolved = predictions.filter((entry) => entry.actualRating !== null).length;
const totalUnresolved = predictions.filter((entry) => entry.actualRating === null).length;

for (const domain of Object.keys(summary)) {
  summary[domain].resolvedShare = totalResolved === 0
    ? 0
    : Number((summary[domain].resolved / totalResolved).toFixed(3));

  summary[domain].calibrationEligible = summary[domain].resolved >= 3;
}

const resolvedCounts = Object.values(summary).map((entry) => entry.resolved);
const maxResolved = Math.max(...resolvedCounts, 0);
const minResolved = Math.min(...resolvedCounts, 0);
const imbalance = maxResolved - minResolved;

const warnings = [];

for (const [domain, entry] of Object.entries(summary)) {
  if (entry.predictions > 0 && entry.resolved === 0) {
    warnings.push(`${domain} has predictions but no resolved outcomes.`);
  }

  if (entry.resolvedShare >= 0.6 && totalResolved >= 3) {
    warnings.push(`${domain} dominates resolved outcomes at ${Math.round(entry.resolvedShare * 100)}%.`);
  }

  if (entry.unresolved >= 4) {
    warnings.push(`${domain} has ${entry.unresolved} unresolved predictions.`);
  }
}

if (imbalance >= 3) {
  warnings.push(`Resolved outcome imbalance is ${imbalance} between highest and lowest domains.`);
}

const recommendation = warnings.length === 0
  ? "Domain balance is acceptable for the current sample."
  : "Resolve outcomes in the weakest domains before trusting broad calibration.";

const report = {
  ok: true,
  generatedAt: new Date().toISOString(),
  totals: {
    predictions: totalPredictions,
    resolved: totalResolved,
    unresolved: totalUnresolved
  },
  domains: summary,
  imbalance,
  warnings,
  recommendation
};

const lines = [];

lines.push("# Outcome Domain Balance");
lines.push("");
lines.push(`- Predictions: **${totalPredictions}**`);
lines.push(`- Resolved: **${totalResolved}**`);
lines.push(`- Unresolved: **${totalUnresolved}**`);
lines.push(`- Resolved imbalance: **${imbalance}**`);
lines.push(`- Recommendation: ${recommendation}`);
lines.push("");

lines.push("## Domains");
lines.push("");

for (const [domain, entry] of Object.entries(summary).sort(([a], [b]) => a.localeCompare(b))) {
  lines.push(
    `- **${domain}** — predictions ${entry.predictions}, resolved ${entry.resolved}, unresolved ${entry.unresolved}, resolved share ${Math.round(entry.resolvedShare * 100)}%, calibration eligible ${entry.calibrationEligible ? "yes" : "no"}`
  );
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
  predictions: totalPredictions,
  resolved: totalResolved,
  unresolved: totalUnresolved,
  domains: Object.keys(summary).length,
  warnings: warnings.length,
  report: mdPath,
  json: jsonPath
}, null, 2));
