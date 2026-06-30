import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { applyCalibration } from "./apply-calibration.mjs";

execFileSync("npm", ["run", "lineage:priority"], { stdio: "pipe" });

const candidates = JSON.parse(
  fs.readFileSync("reports/watchlist-priority.json", "utf8")
);

const next = candidates[0];

if (!next) {
  throw new Error("No film recommendation available.");
}

const predictedRating = Math.min(5, Math.max(1, Math.round((next.priorityScore / 20) * 10) / 10));
const predictedConfidence = Math.min(0.95, Math.max(0.1, Math.round((next.priorityScore / 100) * 100) / 100));

const prediction = {
  id: `film:${next.filmId}:${new Date().toISOString()}`,
  domain: "film",
  itemId: next.filmId,
  title: next.title,
  year: next.year,
  predictedRating: calibrated.predictedRating,
  predictedConfidence: calibrated.predictedConfidence,
  confidence: next.confidence,
  score: next.priorityScore,
  strongestSignal: next.strongestSignal ?? null,
  reasoning: [
    next.strongestSignal,
    {
      category: "lineageScore",
      value: "lineage",
      signalScore: next.lineageScore
    },
    {
      category: "tagScore",
      value: "tags",
      signalScore: next.tagScore
    }
  ].filter(Boolean),
  predictedAt: new Date().toISOString(),
  calibrationApplied: calibrated.calibrationApplied,
  actualRating: null,
  outcomeAt: null
};

const calibration = fs.existsSync("outcome-ledger/reports/calibration-report.json")
  ? JSON.parse(fs.readFileSync("outcome-ledger/reports/calibration-report.json", "utf8"))
  : null;

const calibrated = applyCalibration({
  domain: "film",
  predictedRating: calibrated.predictedRating,
  predictedConfidence: calibrated.predictedConfidence,
  calibration
});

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
