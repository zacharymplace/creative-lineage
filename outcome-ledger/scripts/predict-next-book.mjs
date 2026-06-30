import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { applyCalibration } from "./apply-calibration.mjs";
import { applyAdaptiveWeights, loadAdaptiveWeights } from "./apply-adaptive-weights.mjs";
import { appendPredictionIfNew } from "./prediction-ledger.mjs";
import { selectNextPredictionCandidate } from "./select-next-prediction-candidate.mjs";

execFileSync("npm", ["run", "book:check"], { stdio: "pipe" });

const recommendations = JSON.parse(fs.readFileSync("book-lineage/reports/recommendations.json", "utf8"));
const selected = selectNextPredictionCandidate(recommendations, "book");
const next = selected.candidate;

if (!next) {
  throw new Error(selected.reason);
}

const predictedRating = Math.min(5, Math.max(1, Math.round((next.score / 20) * 10) / 10));
const predictedConfidence = Math.min(0.95, Math.max(0.1, Math.round((next.score / 100) * 100) / 100));

const adaptiveWeights = loadAdaptiveWeights();

const calibration = fs.existsSync("outcome-ledger/reports/calibration-report.json")
  ? JSON.parse(fs.readFileSync("outcome-ledger/reports/calibration-report.json", "utf8"))
  : null;

const weighted = applyAdaptiveWeights({
  predictedRating: weighted.predictedRating,
  predictedConfidence: weighted.predictedConfidence,
  reasoning: next.reasons.slice(0, 5),
  adaptiveWeights
});

const calibrated = applyCalibration({
  domain: "book",
  predictedRating: weighted.predictedRating,
  predictedConfidence: weighted.predictedConfidence,
  calibration
});

const prediction = {
  id: `book:${next.bookId}:${new Date().toISOString()}`,
  domain: "book",
  itemId: next.bookId,
  title: next.title,
  year: next.year,
  predictedRating: calibrated.predictedRating: weighted.predictedRating,
  predictedConfidence: calibrated.predictedConfidence: weighted.predictedConfidence,
  confidence: next.confidence,
  score: next.score,
  strongestSignal: next.reasons[0] ?? null,
  reasoning: next.reasons.slice(0, 5),
  predictedAt: new Date().toISOString(),
  adaptiveWeightsApplied: weighted.adaptiveWeightsApplied,
  calibrationApplied: calibrated.calibrationApplied,
  selection: {
    skipped: selected.skipped,
    reason: selected.reason
  },
  actualRating: null,
  outcomeAt: null
};

const result = appendPredictionIfNew(prediction);

console.log(JSON.stringify(result, null, 2));
