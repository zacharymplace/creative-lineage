import fs from "node:fs";
import { execFileSync } from "node:child_process";

const predictionsPath = "outcome-ledger/data/predictions.json";
const original = fs.readFileSync(predictionsPath, "utf8");

const fixture = [
  {
    id: "book:test-book-2099:smoke",
    domain: "book",
    itemId: "test-book-2099",
    title: "Test Book",
    year: 2099,
    predictedRating: 3.5,
    predictedConfidence: 0.7,
    confidence: "B",
    score: 70,
    strongestSignal: {
      category: "genres",
      value: "test",
      signalScore: 10
    },
    reasoning: [],
    predictedAt: "2099-01-01T00:00:00.000Z",
    actualRating: null,
    outcomeAt: null
  }
];

try {
  fs.writeFileSync(predictionsPath, JSON.stringify(fixture, null, 2) + "\n");

  execFileSync(
    "npm",
    ["run", "outcome:resolve:book", "--", "test-book-2099", "4.5"],
    { stdio: "pipe" }
  );

  const resolved = JSON.parse(fs.readFileSync(predictionsPath, "utf8"))[0];

  if (resolved.actualRating !== 4.5) {
    throw new Error("Expected actualRating to be set.");
  }

  if (resolved.error !== 1) {
    throw new Error(`Expected error to be 1, received ${resolved.error}.`);
  }

  if (resolved.surprise !== "medium") {
    throw new Error(`Expected surprise to be medium, received ${resolved.surprise}.`);
  }

  if (!resolved.outcomeAt) {
    throw new Error("Expected outcomeAt to be set.");
  }

  execFileSync("npm", ["run", "outcome:report"], { stdio: "pipe" });

  console.log("PASS: outcome resolve smoke test passed.");
} finally {
  fs.writeFileSync(predictionsPath, original);
  execFileSync("npm", ["run", "outcome:report"], { stdio: "pipe" });
}
