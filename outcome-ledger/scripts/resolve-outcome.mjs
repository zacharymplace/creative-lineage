import fs from "node:fs";
import { execFileSync } from "node:child_process";

const [domain, itemId, actualRatingRaw] = process.argv.slice(2);

if (!domain || !itemId || actualRatingRaw === undefined) {
  throw new Error(
    "Usage: node outcome-ledger/scripts/resolve-outcome.mjs <domain> <item-id> <actual-rating>"
  );
}

const allowedDomains = new Set(["book", "film", "music"]);

if (!allowedDomains.has(domain)) {
  throw new Error(`Invalid domain: ${domain}`);
}

const actualRating = Number(actualRatingRaw);

if (!Number.isFinite(actualRating) || actualRating < 0 || actualRating > 5) {
  throw new Error("Invalid actual rating: expected 0-5.");
}

const path = "outcome-ledger/data/predictions.json";
const predictions = JSON.parse(fs.readFileSync(path, "utf8"));

const prediction = [...predictions]
  .reverse()
  .find((entry) =>
    entry.domain === domain &&
    entry.itemId === itemId &&
    entry.actualRating === null
  );

if (!prediction) {
  throw new Error(`No unresolved ${domain} prediction found for ${itemId}.`);
}

prediction.actualRating = actualRating;
prediction.outcomeAt = new Date().toISOString();
prediction.error = Math.round(Math.abs(prediction.predictedRating - actualRating) * 10) / 10;
prediction.surprise = prediction.error >= 1.5
  ? "high"
  : prediction.error >= 0.75
    ? "medium"
    : "low";

fs.writeFileSync(path, JSON.stringify(predictions, null, 2) + "\n");

execFileSync("npm", ["run", "outcome:report"], { stdio: "inherit" });

console.log(JSON.stringify({
  ok: true,
  domain,
  itemId,
  title: prediction.title,
  predictedRating: prediction.predictedRating,
  actualRating: prediction.actualRating,
  error: prediction.error,
  surprise: prediction.surprise
}, null, 2));
