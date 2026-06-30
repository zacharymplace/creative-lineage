import fs from "node:fs";

const predictions = JSON.parse(
  fs.readFileSync("outcome-ledger/data/predictions.json", "utf8")
);

const domains = [...new Set(predictions.map((entry) => entry.domain))].sort();

const byDomain = Object.fromEntries(
  domains.map((domain) => {
    const entries = predictions.filter((entry) => entry.domain === domain);
    const unresolved = entries.filter((entry) => entry.actualRating === null);
    const resolved = entries.filter((entry) => Number.isFinite(entry.actualRating));

    return [
      domain,
      {
        predictions: entries.length,
        resolved: resolved.length,
        unresolved: unresolved.length,
        latestPrediction: entries.at(-1) ?? null,
        nextToResolve: unresolved[0] ?? null
      }
    ];
  })
);

const unresolved = predictions.filter((entry) => entry.actualRating === null);
const resolved = predictions.filter((entry) => Number.isFinite(entry.actualRating));

const status = {
  ok: true,
  predictions: predictions.length,
  resolved: resolved.length,
  unresolved: unresolved.length,
  domains: byDomain,
  nextToResolve: unresolved[0] ?? null,
  calibrationReady: resolved.length >= 3
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(status, null, 2));
} else {
  console.log("Outcome Status");
  console.log("");
  console.log(`Predictions: ${status.predictions}`);
  console.log(`Resolved: ${status.resolved}`);
  console.log(`Unresolved: ${status.unresolved}`);
  console.log(`Calibration ready: ${status.calibrationReady ? "yes" : "no"}`);
  console.log("");

  console.log("By domain:");
  for (const [domain, entry] of Object.entries(status.domains)) {
    console.log(`- ${domain}: ${entry.unresolved} unresolved / ${entry.predictions} total`);
  }

  console.log("");
  if (status.nextToResolve) {
    console.log(`Next to resolve: ${status.nextToResolve.title} (${status.nextToResolve.domain})`);
  } else {
    console.log("Next to resolve: none");
  }
}
