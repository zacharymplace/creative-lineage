import {
  appendPredictionIfNew,
  findUnresolvedPrediction
} from "../outcome-ledger/scripts/prediction-ledger.mjs";

const predictions = [
  {
    id: "test:book:resolved",
    domain: "book",
    itemId: "test-book",
    title: "Test Book",
    predictedRating: 3,
    actualRating: 4
  },
  {
    id: "test:book:unresolved",
    domain: "book",
    itemId: "test-book",
    title: "Test Book",
    predictedRating: 3.5,
    actualRating: null
  }
];

const existing = findUnresolvedPrediction(predictions, "book", "test-book");

if (!existing) {
  throw new Error("Expected unresolved prediction to be found.");
}

const missing = findUnresolvedPrediction(predictions, "music", "test-book");

if (missing !== null) {
  throw new Error("Expected unrelated domain lookup to return null.");
}

const before = JSON.stringify(predictions);

const result = appendPredictionIfNew({
  id: "test:book:new",
  domain: "book",
  itemId: "test-book",
  title: "Test Book",
  predictedRating: 4,
  predictedConfidence: 0.8,
  actualRating: null
}, {
  predictions
});

if (!result.duplicate) {
  throw new Error("Expected duplicate prediction to be flagged.");
}

if (result.appended) {
  throw new Error("Expected duplicate prediction not to append.");
}

if (JSON.stringify(predictions) !== before) {
  throw new Error("Expected duplicate guard not to mutate predictions.");
}

console.log("PASS: outcome duplicate guard smoke test passed.");
