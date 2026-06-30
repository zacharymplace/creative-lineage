import fs from "node:fs";

const priorityPath = "reports/watchlist-priority.json";

if (!fs.existsSync(priorityPath)) {
  throw new Error("Missing watchlist priority report. Run npm run lineage:priority first.");
}

const priorities = JSON.parse(fs.readFileSync(priorityPath, "utf8"));
const next = priorities[0];

if (!next) {
  console.log(JSON.stringify({
    ok: true,
    next: null,
    message: "No candidate watchlist items available."
  }, null, 2));
  process.exit(0);
}

const output = {
  ok: true,
  filmId: next.filmId,
  title: next.title,
  year: next.year,
  confidence: next.confidence,
  priorityScore: next.priorityScore,
  totalScore: next.totalScore,
  lineageScore: next.lineageScore,
  tagScore: next.tagScore,
  strongestSignal: next.strongestSignal ?? null,
  reason: next.strongestSignal
    ? `${next.title} is the next best watch because it has the strongest combined priority and lineage signal through ${next.strongestSignal.name}.`
    : `${next.title} is the next best watch by priority score.`
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(output, null, 2));
} else {
  console.log(`${output.title} (${output.year})`);
  console.log(`Priority score: ${output.priorityScore.toFixed(1)}`);
  console.log(`Confidence: ${output.confidence}`);
  console.log(output.reason);
}
