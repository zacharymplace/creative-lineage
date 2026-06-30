import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/recommend-films.mjs"], {
  stdio: "inherit"
});

const recommendations = JSON.parse(fs.readFileSync("reports/recommendations.json", "utf8"));

if (recommendations.length === 0) {
  throw new Error("Expected at least one recommendation.");
}

for (const recommendation of recommendations) {
  if (!Object.hasOwn(recommendation, "questionnaireBoost")) {
    throw new Error(`Missing questionnaireBoost for ${recommendation.title}.`);
  }

  if (!Number.isFinite(recommendation.questionnaireBoost)) {
    throw new Error(`Invalid questionnaireBoost for ${recommendation.title}.`);
  }
}

const report = fs.readFileSync("reports/recommendations.md", "utf8");

if (!report.includes("Questionnaire boost:")) {
  throw new Error("Expected recommendations report to include Questionnaire boost.");
}

console.log("PASS: questionnaire boost recommendation smoke test passed.");
