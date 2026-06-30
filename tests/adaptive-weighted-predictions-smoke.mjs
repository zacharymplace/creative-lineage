import fs from "node:fs";
import { execFileSync } from "node:child_process";

const predictionsPath = "outcome-ledger/data/predictions.json";
const original = fs.readFileSync(predictionsPath, "utf8");

try {
  const predictions = JSON.parse(original);

  const openBookIds = new Set(
    predictions
      .filter((entry) => entry.domain === "book" && entry.actualRating === null)
      .map((entry) => entry.itemId)
  );

  const fixture = predictions.filter(
    (entry) => !(entry.domain === "book" && entry.actualRating === null)
  );

  fs.writeFileSync(predictionsPath, JSON.stringify(fixture, null, 2) + "\n");

  execFileSync("npm", ["run", "outcome:weights"], { stdio: "pipe" });
  execFileSync("npm", ["run", "outcome:predict:book"], { stdio: "pipe" });

  const next = JSON.parse(fs.readFileSync(predictionsPath, "utf8")).at(-1);

  if (next.domain !== "book") {
    throw new Error("Expected latest prediction to be book.");
  }

  if (!next.adaptiveWeightsApplied) {
    throw new Error("Expected adaptiveWeightsApplied to be recorded.");
  }

  if (typeof next.adaptiveWeightsApplied.matchedSignals !== "number") {
    throw new Error("Expected matchedSignals to be numeric.");
  }

  if (openBookIds.has(next.itemId)) {
    throw new Error("Expected test prediction not to reuse originally unresolved book item.");
  }

  console.log("PASS: adaptive weighted prediction smoke test passed.");
} finally {
  fs.writeFileSync(predictionsPath, original);
  execFileSync("npm", ["run", "outcome:report"], { stdio: "pipe" });
}
