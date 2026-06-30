import fs from "node:fs";

export const predictionsPath = "outcome-ledger/data/predictions.json";

export function readPredictions() {
  return JSON.parse(fs.readFileSync(predictionsPath, "utf8"));
}

export function writePredictions(predictions) {
  fs.writeFileSync(predictionsPath, JSON.stringify(predictions, null, 2) + "\n");
}

export function findUnresolvedPrediction(predictions, domain, itemId) {
  return predictions.find((entry) =>
    entry.domain === domain &&
    entry.itemId === itemId &&
    entry.actualRating === null
  ) ?? null;
}

export function appendPredictionIfNew(prediction) {
  const predictions = readPredictions();
  const existing = findUnresolvedPrediction(predictions, prediction.domain, prediction.itemId);

  if (existing) {
    return {
      ok: true,
      appended: false,
      duplicate: true,
      prediction: existing
    };
  }

  predictions.push(prediction);
  writePredictions(predictions);

  return {
    ok: true,
    appended: true,
    duplicate: false,
    prediction
  };
}
