import fs from "node:fs";
import { execFileSync } from "node:child_process";

const predictionsPath = "outcome-ledger/data/predictions.json";
const attributionJsonPath = "outcome-ledger/reports/signal-attribution.json";
const attributionMdPath = "outcome-ledger/reports/signal-attribution.md";

const originalPredictions = fs.readFileSync(predictionsPath, "utf8");
const originalAttributionJson = fs.existsSync(attributionJsonPath)
  ? fs.readFileSync(attributionJsonPath, "utf8")
  : null;
const originalAttributionMd = fs.existsSync(attributionMdPath)
  ? fs.readFileSync(attributionMdPath, "utf8")
  : null;

const fixture = [
  {
    id: "test:helped",
    domain: "book",
    itemId: "helped-book",
    title: "Helped Book",
    predictedRating: 3,
    actualRating: 4,
    reasoning: [
      { category: "themes", value: "memory" }
    ]
  },
  {
    id: "test:hurt",
    domain: "film",
    itemId: "hurt-film",
    title: "Hurt Film",
    predictedRating: 4,
    actualRating: 3,
    reasoning: [
      { category: "modes", value: "bleak" }
    ]
  },
  {
    id: "test:neutral",
    domain: "music",
    itemId: "neutral-music",
    title: "Neutral Music",
    predictedRating: 3.1,
    actualRating: 3,
    reasoning: [
      { category: "moods", value: "quiet" }
    ]
  },
  {
    id: "test:unresolved",
    domain: "book",
    itemId: "ignored-book",
    title: "Ignored Book",
    predictedRating: 2,
    actualRating: null,
    reasoning: [
      { category: "themes", value: "ignored" }
    ]
  }
];

try {
  fs.writeFileSync(predictionsPath, JSON.stringify(fixture, null, 2) + "\n");

  execFileSync("npm", ["run", "outcome:attribution"], { stdio: "pipe" });

  const report = JSON.parse(fs.readFileSync(attributionJsonPath, "utf8"));

  if (report.resolved !== 3) {
    throw new Error(`Expected 3 resolved fixture outcomes, got ${report.resolved}.`);
  }

  if (report.signals !== 3) {
    throw new Error(`Expected 3 attributed fixture signals, got ${report.signals}.`);
  }

  if (report.buckets.helped !== 1) {
    throw new Error(`Expected 1 helped signal, got ${report.buckets.helped}.`);
  }

  if (report.buckets.hurt !== 1) {
    throw new Error(`Expected 1 hurt signal, got ${report.buckets.hurt}.`);
  }

  if (report.buckets.neutral !== 1) {
    throw new Error(`Expected 1 neutral signal, got ${report.buckets.neutral}.`);
  }

  const ignored = report.signalAttributions.find((entry) => entry.key === "themes:ignored");

  if (ignored) {
    throw new Error("Expected unresolved prediction signal to be ignored.");
  }

  console.log("PASS: outcome signal attribution smoke test passed.");
} finally {
  fs.writeFileSync(predictionsPath, originalPredictions);

  if (originalAttributionJson === null) {
    fs.rmSync(attributionJsonPath, { force: true });
  } else {
    fs.writeFileSync(attributionJsonPath, originalAttributionJson);
  }

  if (originalAttributionMd === null) {
    fs.rmSync(attributionMdPath, { force: true });
  } else {
    fs.writeFileSync(attributionMdPath, originalAttributionMd);
  }
}
