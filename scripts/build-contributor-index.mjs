import fs from "node:fs";

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("data/ratings.json", "utf8"));

const ratingByFilmId = new Map(ratings.map((entry) => [entry.filmId, entry.rating]));

const categories = {
  productionCompanies: "Production Company",
  producers: "Producer",
  directors: "Director",
  writers: "Writer",
  cinematographers: "Cinematographer",
  editors: "Editor",
  composers: "Composer"
};

const contributors = new Map();

for (const film of films) {
  const rating = ratingByFilmId.get(film.id) ?? null;

  for (const [category, label] of Object.entries(categories)) {
    for (const name of film[category] ?? []) {
      const key = `${category}:${name}`;
      const existing = contributors.get(key) ?? {
        id: key,
        name,
        category,
        label,
        filmCount: 0,
        ratedFilmCount: 0,
        averageRating: null,
        ratedScoreTotal: 0,
        films: []
      };

      existing.filmCount += 1;

      if (rating !== null) {
        existing.ratedFilmCount += 1;
        existing.ratedScoreTotal += rating;
      }

      existing.films.push({
        id: film.id,
        title: film.title,
        year: film.year,
        rating
      });

      contributors.set(key, existing);
    }
  }
}

const index = [...contributors.values()]
  .map((entry) => ({
    ...entry,
    averageRating: entry.ratedFilmCount > 0
      ? Math.round((entry.ratedScoreTotal / entry.ratedFilmCount) * 10) / 10
      : null
  }))
  .sort((a, b) =>
    b.ratedFilmCount - a.ratedFilmCount ||
    b.filmCount - a.filmCount ||
    (b.averageRating ?? 0) - (a.averageRating ?? 0) ||
    a.name.localeCompare(b.name)
  );

const lines = ["# Creative Lineage Contributor Index", ""];

for (const entry of index.slice(0, 40)) {
  lines.push(`## ${entry.name}`);
  lines.push("");
  lines.push(`Role: **${entry.label}**`);
  lines.push(`Films indexed: **${entry.filmCount}**`);
  lines.push(`Rated films: **${entry.ratedFilmCount}**`);
  lines.push(`Average rating: **${entry.averageRating ?? "unrated"}**`);
  lines.push("");
  lines.push("Films:");
  for (const film of entry.films.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))) {
    const ratingText = film.rating === null ? "unrated" : `${film.rating}/5`;
    lines.push(`- ${film.title} (${film.year}) — ${ratingText}`);
  }
  lines.push("");
}

fs.writeFileSync("reports/contributor-index.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/contributor-index.json", JSON.stringify(index, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  contributors: index.length,
  report: "reports/contributor-index.md",
  json: "reports/contributor-index.json"
}, null, 2));
