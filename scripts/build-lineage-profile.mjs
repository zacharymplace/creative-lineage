import fs from "node:fs";

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("data/ratings.json", "utf8"));

const filmById = new Map(films.map((film) => [film.id, film]));

const weights = {
  productionCompanies: 5,
  producers: 7,
  directors: 9,
  writers: 8,
  cinematographers: 6,
  editors: 5,
  composers: 5,
  tags: 3
};

const labels = {
  productionCompanies: "Production Company",
  producers: "Producer",
  directors: "Director",
  writers: "Writer",
  cinematographers: "Cinematographer",
  editors: "Editor",
  composers: "Composer",
  tags: "Taste Tag"
};

const signals = new Map();

for (const entry of ratings) {
  const film = filmById.get(entry.filmId);
  if (!film) throw new Error(`Missing film: ${entry.filmId}`);

  for (const [category, weight] of Object.entries(weights)) {
    for (const value of film[category] ?? []) {
      const key = `${category}:${value}`;
      const signal = signals.get(key) ?? {
        category,
        label: labels[category],
        name: value,
        score: 0,
        appearances: 0,
        films: []
      };

      signal.score += weight * (entry.rating / 5);
      signal.appearances += 1;
      signal.films.push(`${film.title} (${film.year})`);
      signals.set(key, signal);
    }
  }
}

const ranked = [...signals.values()]
  .filter((signal) => signal.appearances >= 2 || signal.score >= 8)
  .sort((a, b) => b.score - a.score || b.appearances - a.appearances || a.name.localeCompare(b.name));

fs.mkdirSync("reports", { recursive: true });

const lines = [
  "# Creative Lineage Profile",
  "",
  "## Strongest Taste Signals",
  ""
];

for (const signal of ranked) {
  lines.push(`- **${signal.name}** — ${signal.label}; score ${signal.score.toFixed(1)}; ${signal.appearances} appearance(s)`);
  lines.push(`  - ${[...new Set(signal.films)].join("; ")}`);
}

lines.push("");
lines.push("## Interpretation");
lines.push("");
lines.push("This profile ranks recurring creative-lineage signals across highly rated films.");

fs.writeFileSync("reports/lineage-profile.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/lineage-profile.json", JSON.stringify(ranked, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  signals: ranked.length,
  report: "reports/lineage-profile.md",
  json: "reports/lineage-profile.json"
}, null, 2));
