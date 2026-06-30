import fs from "node:fs";
import { execFileSync } from "node:child_process";

const predictionsPath = "outcome-ledger/data/predictions.json";
const reportJsonPath = "outcome-ledger/reports/confidence-accuracy.json";
const reportMdPath = "outcome-ledger/reports/confidence-accuracy.md";

const originalPredictions = fs.readFileSync(predictionsPath, "utf8");
const originalReportJson = fs.existsSync(reportJsonPath)
  ? fs.readFileSync(reportJsonPath, "utf8")
  : null;
const originalReportMd = fs.existsSync(reportMdPath)
  ? fs.readFileSync(reportMdPath, "utf8")
  : null;

const fixture = [
  {
    id: "test:high-right",
    domain: "film",
    itemId: "high-right",
    title: "High Right",
    predictedRating: 4,
    predictedConfidence: 0.8,
    actualRating: 4,
    predictedAt: "2026-01-01T00:00:00.000Z",
    outcomeAt: "2026-01-02T00:00:00.000Z",
    reasoning: []
  },
  {
    id: "test:high-wrong",
    domain: "book",
    itemId: "high-wrong",
    title: "High Wrong",
    predictedRating: 5,
    predictedConfidence: 0.9,
    actualRating: 3,
    predictedAt: "2026-01-01T00:00:00.000Z",
    outcomeAt: "2026-01-02T00:00:00.000Z",
    reasoning: []
  },
  {
    id: "test:medium",
    domain: "music",
    itemId: "medium",
    title: "Medium",
    predictedRating: 3.5,
    predictedConfidence: 0.6,
    actualRating: 4,
    predictedAt: "2026-01-01T00:00:00.000Z",
    outcomeAt: "2026-01-02T00:00:00.000Z",
    reasoning: []
  },
  {
    id: "test:low",
    domain: "film",
    itemId: "low",
    title: "Low",
    predictedRating: 2,
    predictedConfidence: 0.3,
    actualRating: 2.5,
    predictedAt: "2026-01-01T00:00:00.000Z",
    outcomeAt: "2026-01-02T00:00:00.000Z",
    reasoning: []
  },
  {
    id: "test:unresolved",
    domain: "book",
    itemId: "unresolved",
    title: "Unresolved",
    predictedRating: 4,
    predictedConfidence: 0.95,
    actualRating: null,
    predictedAt: "2026-01-01T00:00:00.000Z",
    outcomeAt: null,
    reasoning: []
  }
];

try {
  fs.writeFileSync(predictionsPath, JSON.stringify(fixture, null, 2) + "\n");

  execFileSync("npm", ["run", "outcome:confidence"], { stdio: "pipe" });

  const report = JSON.parse(fs.readFileSync(reportJsonPath, "utf8"));

  if (report.resolved !== 4) {
    throw new Error(`Expected 4 resolved outcomes, got ${report.resolved}.`);
  }

  if (report.highConfidenceWrong.length !== 1) {
    throw new Error(`Expected 1 high-confidence miss, got ${report.highConfidenceWrong.length}.`);
  }

  if (report.highConfidenceWrong[0].title !== "High Wrong") {
    throw new Error("Expected High Wrong to be surfaced as high-confidence miss.");
  }

  if (report.buckets.high.predictions !== 2) {
    throw new Error(`Expected 2 high-confidence predictions, got ${report.buckets.high.predictions}.`);
  }

  if (report.buckets.medium.predictions !== 1) {
    throw new Error(`Expected 1 medium-confidence prediction, got ${report.buckets.medium.predictions}.`);
  }

  if (report.buckets.low.predictions !== 1) {
    throw new Error(`Expected 1 low-confidence prediction, got ${report.buckets.low.predictions}.`);
  }

  if (report.warnings.length < 1) {
    throw new Error("Expected at least one warning for high-confidence miss.");
  }

  console.log("PASS: outcome confidence accuracy smoke test passed.");
} finally {
  fs.writeFileSync(predictionsPath, originalPredictions);

  if (originalReportJson === null) {
    fs.rmSync(reportJsonPath, { force: true });
  } else {
    fs.writeFileSync(reportJsonPath, originalReportJson);
  }

  if (originalReportMd === null) {
    fs.rmSync(reportMdPath, { force: true });
  } else {
    fs.writeFileSync(reportMdPath, originalReportMd);
  }
}
