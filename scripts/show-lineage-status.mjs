import fs from "node:fs";
import { execFileSync } from "node:child_process";

function readJson(path, fallback) {
  return fs.existsSync(path)
    ? JSON.parse(fs.readFileSync(path, "utf8"))
    : fallback;
}

execFileSync("node", ["scripts/build-watchlist-priority.mjs"], { stdio: "pipe" });
execFileSync("node", ["scripts/build-import-status.mjs"], { stdio: "pipe" });
execFileSync("node", ["scripts/build-questionnaire-report.mjs"], { stdio: "pipe" });

const films = readJson("data/films.json", []);
const ratings = readJson("data/ratings.json", []);
const recommendations = readJson("reports/recommendations.json", []);
const questionnaires = readJson("reports/questionnaires/post-watch-report.json", { responses: [] });
const importStatus = readJson("reports/import-status.json", []);
const priorities = readJson("reports/watchlist-priority.json", []);
const next = priorities[0] ?? null;

const status = {
  ok: true,
  counts: {
    films: films.length,
    ratings: ratings.length,
    questionnaireResponses: questionnaires.responses.length,
    recommendations: recommendations.length,
    watchlistCandidates: priorities.length
  },
  nextWatch: next
    ? {
        filmId: next.filmId,
        title: next.title,
        year: next.year,
        confidence: next.confidence,
        priorityScore: next.priorityScore
      }
    : null,
  imports: importStatus,
  guardCoverage: {
    promoteUnpromote: fs.existsSync("tests/promote-unpromote-smoke.mjs"),
    intake: fs.existsSync("tests/intake-smoke.mjs"),
    letterboxdApply: fs.existsSync("tests/letterboxd-apply-guard.mjs"),
    questionnaireBoost: fs.existsSync("tests/questionnaire-boost-smoke.mjs"),
    lineageNext: fs.existsSync("tests/lineage-next-smoke.mjs")
  }
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(status, null, 2));
} else {
  console.log("Creative Lineage Status");
  console.log("");
  console.log(`Films: ${status.counts.films}`);
  console.log(`Ratings: ${status.counts.ratings}`);
  console.log(`Questionnaire responses: ${status.counts.questionnaireResponses}`);
  console.log(`Recommendations: ${status.counts.recommendations}`);
  console.log(`Watchlist candidates: ${status.counts.watchlistCandidates}`);
  console.log("");

  if (status.nextWatch) {
    console.log(`Next watch: ${status.nextWatch.title} (${status.nextWatch.year})`);
    console.log(`Priority score: ${status.nextWatch.priorityScore.toFixed(1)}`);
    console.log(`Confidence: ${status.nextWatch.confidence}`);
  } else {
    console.log("Next watch: none");
  }

  console.log("");
  console.log("Import adapters:");
  for (const adapter of status.imports) {
    console.log(
      `- ${adapter.adapter}: preview=${adapter.preview ? "yes" : "no"}, apply=${adapter.apply ? "yes" : "no"}, guarded=${adapter.guarded ? "yes" : "no"}`
    );
  }

  console.log("");
  console.log("Guard coverage:");
  for (const [key, value] of Object.entries(status.guardCoverage)) {
    console.log(`- ${key}: ${value ? "yes" : "no"}`);
  }
}
