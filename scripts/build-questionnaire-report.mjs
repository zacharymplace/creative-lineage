import fs from "node:fs";

const schema = JSON.parse(fs.readFileSync("data/questionnaires/post-watch-schema.json", "utf8"));
const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const filmById = new Map(films.map((film) => [film.id, film]));

const files = fs
  .readdirSync("data/questionnaires")
  .filter((file) => file.endsWith(".json") && file !== "post-watch-schema.json")
  .sort();

const responses = files.map((file) => {
  const response = JSON.parse(fs.readFileSync(`data/questionnaires/${file}`, "utf8"));
  const film = filmById.get(response.filmId);

  if (!film) {
    throw new Error(`Questionnaire references unknown film: ${response.filmId}`);
  }

  for (const key of schema.contributorSignals) {
    const value = response.contributorSignals?.[key];

    if (!Number.isFinite(value) || value < schema.scale.min || value > schema.scale.max) {
      throw new Error(`Invalid contributor signal ${key} for ${response.filmId}`);
    }
  }

  return { ...response, title: film.title, year: film.year };
});

const aggregate = Object.fromEntries(
  schema.contributorSignals.map((key) => {
    const values = responses.map((response) => response.contributorSignals[key]);
    const average = values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : 0;

    return [key, Number(average.toFixed(2))];
  })
);

const lines = [
  "# Creative Lineage Post-Watch Questionnaire Report",
  "",
  "## Aggregate contributor signals",
  ""
];

for (const [key, value] of Object.entries(aggregate)) {
  lines.push(`- ${key}: **${value}**`);
}

lines.push("");
lines.push("## Responses");
lines.push("");

for (const response of responses) {
  lines.push(`### ${response.title} (${response.year})`);
  lines.push("");
  lines.push(`Overall rating: **${response.overallRating}/5**`);
  lines.push(`Watched at: **${response.watchedAt}**`);
  lines.push("");
  lines.push("Contributor signals:");
  for (const [key, value] of Object.entries(response.contributorSignals)) {
    lines.push(`- ${key}: **${value}/5**`);
  }
  lines.push("");
  lines.push(`Notes: ${response.notes}`);
  lines.push("");
}

fs.writeFileSync("reports/questionnaires/post-watch-report.md", lines.join("\n") + "\n");
fs.writeFileSync(
  "reports/questionnaires/post-watch-report.json",
  JSON.stringify({ responses, aggregate }, null, 2) + "\n"
);

console.log(JSON.stringify({
  ok: true,
  responses: responses.length,
  report: "reports/questionnaires/post-watch-report.md",
  json: "reports/questionnaires/post-watch-report.json"
}, null, 2));
