import fs from "node:fs";

const [predictionId, actualRatingRaw] = process.argv.slice(2);

if (!predictionId || !actualRatingRaw) {
  throw new Error("Usage: node outcome-ledger/scripts/record-outcome.mjs <prediction-id> <actual-rating>");
}

const actualRating = Number(actualRatingRaw);

if (!Number.isFinite(actualRating) || actualRating < 0 || actualRating > 5) {
  throw new Error("Actual rating must be a number from 0 to 5.");
}

const predictions = JSON.parse(fs.readFileSync("outcome-ledger/data/predictions.json", "utf8"));
const prediction = predictions.find((entry) => entry.id === predictionId);

if (!prediction) {
  throw new Error(`Prediction not found: ${predictionId}`);
}

prediction.actualRating = actualRating;
prediction.outcomeAt = new Date().toISOString();
prediction.error = Math.round(Math.abs(prediction.predictedRating - actualRating) * 10) / 10;
prediction.surprise = prediction.error >= 1.5 ? "high" : prediction.error >= 0.75 ? "medium" : "low";

fs.writeFileSync("outcome-ledger/data/predictions.json", JSON.stringify(predictions, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  prediction
}, null, 2));
