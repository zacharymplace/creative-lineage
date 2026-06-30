import fs from "node:fs";

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const watchlist = JSON.parse(fs.readFileSync("data/watchlist.json", "utf8"));
const recommendations = JSON.parse(fs.readFileSync("reports/recommendations.json", "utf8"));

const filmById = new Map(films.map((film) => [film.id, film]));
const recommendationByTitle = new Map(
  recommendations.map((recommendation) => [recommendation.title, recommendation])
);

const rows = watchlist.map((entry) => {
  const film = filmById.get(entry.filmId);

  if (!film) {
    throw new Error(`Watchlist references missing film: ${entry.filmId}`);
  }

  const recommendation = recommendationByTitle.get(film.title);

  return {
    ...entry,
    title: film.title,
    year: film.year,
    confidence: recommendation?.confidence ?? "unscored",
    totalScore: recommendation?.totalScore ?? 0,
    lineageScore: recommendation?.lineageScore ?? 0,
    tagScore: recommendation?.tagScore ?? 0
  };
});

rows.sort((a, b) => b.totalScore - a.totalScore || a.title.localeCompare(b.title));

const lines = ["# Creative Lineage Watchlist", ""];

for (const row of rows) {
  lines.push(`## ${row.title} (${row.year})`);
  lines.push("");
  lines.push(`Status: **${row.status}**`);
  lines.push(`Confidence: **${row.confidence}**`);
  lines.push(`Total score: **${row.totalScore}**`);
  lines.push(`Lineage score: **${row.lineageScore}**`);
  lines.push(`Tag score: **${row.tagScore}**`);
  lines.push(`Source: ${row.source}`);
  lines.push("");
  lines.push(`Notes: ${row.notes}`);
  lines.push("");
}

fs.writeFileSync("reports/watchlist.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/watchlist.json", JSON.stringify(rows, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  watchlistItems: rows.length,
  report: "reports/watchlist.md",
  json: "reports/watchlist.json"
}, null, 2));
