import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "music:check"], { stdio: "pipe" });

const recommendations = JSON.parse(
  fs.readFileSync("music-lineage/reports/recommendations.json", "utf8")
);

const next = recommendations[0];

if (!next) {
  throw new Error("No music recommendation available.");
}

const predictedRating = Math.min(5, Math.max(1, Math.round((next.score / 8) * 10) / 10));
const predictedConfidence = Math.min(0.95, Math.max(0.1, Math.round((next.score / 50) * 100) / 100));

const prediction = {
  id: `music:${next.releaseId}:${new Date().toISOString()}`,
  domain: "music",
  itemId: next.releaseId,
  title: next.title,
  year: next.year,
  artists: next.artists,
  predictedRating,
  predictedConfidence,
  confidence: next.confidence,
  score: next.score,
  strongestSignal: next.reasons[0] ?? null,
  reasoning: next.reasons.slice(0, 5),
  predictedAt: new Date().toISOString(),
  actualRating: null,
  outcomeAt: null
};

const predictions = JSON.parse(
  fs.readFileSync("outcome-ledger/data/predictions.json", "utf8")
);

predictions.push(prediction);

fs.writeFileSync(
  "outcome-ledger/data/predictions.json",
  JSON.stringify(predictions, null, 2) + "\n"
);

console.log(JSON.stringify({
  ok: true,
  prediction
}, null, 2));
