import fs from "node:fs";
import { execFileSync } from "node:child_process";

const predictionsPath = "outcome-ledger/data/predictions.json";
const calibrationJsonPath = "outcome-ledger/reports/calibration-report.json";
const calibrationMdPath = "outcome-ledger/reports/calibration-report.md";

const originalPredictions = fs.readFileSync(predictionsPath, "utf8");
const originalCalibrationJson = fs.existsSync(calibrationJsonPath)
  ? fs.readFileSync(calibrationJsonPath, "utf8")
  : null;
const originalCalibrationMd = fs.existsSync(calibrationMdPath)
  ? fs.readFileSync(calibrationMdPath, "utf8")
  : null;

const fixture = [
  {
    id: "test:book:one",
    domain: "book",
    itemId: "book-one",
    title: "Book One",
    predictedRating: 3,
    actualRating: 4,
    predictedConfidence: 0.5,
    reasoning: []
  },
  {
    id: "test:film:one",
    domain: "film",
    itemId: "film-one",
    title: "Film One",
    predictedRating: 4,
    actualRating: 4,
    predictedConfidence: 0.6,
    reasoning: []
  },
  {
    id: "test:music:one",
    domain: "music",
    itemId: "music-one",
    title: "Music One",
    predictedRating: 3,
    actualRating: 3.5,
    predictedConfidence: 0.4,
    reasoning: []
  },
  {
    id: "test:unresolved",
    domain: "book",
    itemId: "unresolved-book",
    title: "Unresolved Book",
    predictedRating: 5,
    actualRating: null,
    predictedConfidence: 0.9,
    reasoning: []
  }
];

try {
  fs.writeFileSync(predictionsPath, JSON.stringify(fixture, null, 2) + "\n");

  execFileSync("npm", ["run", "outcome:calibrate"], { stdio: "pipe" });

  const report = JSON.parse(fs.readFileSync(calibrationJsonPath, "utf8"));

  if (report.resolved !== 3) {
    throw new Error(`Expected 3 resolved outcomes, got ${report.resolved}.`);
  }

  if (report.calibrationReady !== true) {
    throw new Error("Expected calibrationReady to be true.");
  }

  if (!report.overall) {
    throw new Error("Expected overall calibration summary.");
  }

  if (typeof report.overall.ratingAdjustment !== "number") {
    throw new Error("Expected numeric overall ratingAdjustment.");
  }

  if (!report.domains.book || !report.domains.film || !report.domains.music) {
    throw new Error("Expected book, film, and music domain calibration summaries.");
  }

  console.log("PASS: outcome calibration ready smoke test passed.");
} finally {
  fs.writeFileSync(predictionsPath, originalPredictions);

  if (originalCalibrationJson === null) {
    fs.rmSync(calibrationJsonPath, { force: true });
  } else {
    fs.writeFileSync(calibrationJsonPath, originalCalibrationJson);
  }

  if (originalCalibrationMd === null) {
    fs.rmSync(calibrationMdPath, { force: true });
  } else {
    fs.writeFileSync(calibrationMdPath, originalCalibrationMd);
  }
}
