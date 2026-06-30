import { selectNextPredictionCandidate } from "../outcome-ledger/scripts/select-next-prediction-candidate.mjs";

const candidates = [
  {
    bookId: "already-open",
    title: "Already Open",
    score: 90
  },
  {
    bookId: "next-clean",
    title: "Next Clean",
    score: 80
  }
];

const predictions = [
  {
    id: "book:already-open:test",
    domain: "book",
    itemId: "already-open",
    actualRating: null
  }
];

const selected = selectNextPredictionCandidate(candidates, "book", { predictions });

if (!selected.ok) {
  throw new Error("Expected candidate selection to succeed.");
}

if (selected.candidate.bookId !== "next-clean") {
  throw new Error(`Expected next-clean, received ${selected.candidate.bookId}.`);
}

if (selected.skipped !== 1) {
  throw new Error(`Expected skipped count 1, received ${selected.skipped}.`);
}

const blocked = selectNextPredictionCandidate(
  candidates,
  "book",
  {
    predictions: [
      ...predictions,
      {
        id: "book:next-clean:test",
        domain: "book",
        itemId: "next-clean",
        actualRating: null
      }
    ]
  }
);

if (blocked.ok) {
  throw new Error("Expected selection to fail when all candidates are unresolved.");
}

if (blocked.reason !== "No candidate without unresolved prediction.") {
  throw new Error(`Unexpected blocked reason: ${blocked.reason}`);
}

console.log("PASS: outcome next candidate smoke test passed.");
