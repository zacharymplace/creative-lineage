import fs from "node:fs";

const query = process.argv.slice(2).join(" ").trim();

if (!query) {
  throw new Error('Usage: node scripts/show-contributor.mjs "<contributor name>"');
}

const contributors = JSON.parse(fs.readFileSync("reports/contributor-index.json", "utf8"));
const profile = JSON.parse(fs.readFileSync("reports/lineage-profile.json", "utf8"));

const matches = contributors.filter((entry) =>
  entry.name.toLowerCase().includes(query.toLowerCase())
);

if (matches.length === 0) {
  throw new Error(`No contributor found for query: ${query}`);
}

const profileByKey = new Map(
  profile.map((signal) => [`${signal.category}:${signal.name}`, signal])
);

const lines = ["# Creative Lineage Contributor Detail", ""];

for (const contributor of matches) {
  const signal = profileByKey.get(contributor.id);

  lines.push(`## ${contributor.name}`);
  lines.push("");
  lines.push(`Role: **${contributor.label}**`);
  lines.push(`Films indexed: **${contributor.filmCount}**`);
  lines.push(`Rated films: **${contributor.ratedFilmCount}**`);
  lines.push(`Average rating: **${contributor.averageRating ?? "unrated"}**`);

  if (signal) {
    lines.push(`Profile signal score: **${signal.score.toFixed(1)}**`);
    lines.push(`Profile signal appearances: **${signal.appearances}**`);
  } else {
    lines.push("Profile signal score: **not yet a strong profile signal**");
  }

  lines.push("");
  lines.push("Films:");

  for (const film of contributor.films.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))) {
    const ratingText = film.rating === null ? "unrated" : `${film.rating}/5`;
    lines.push(`- ${film.title} (${film.year}) — ${ratingText}`);
  }

  lines.push("");
}

fs.writeFileSync("reports/contributor-detail.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/contributor-detail.json", JSON.stringify(matches, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  query,
  matches: matches.length,
  report: "reports/contributor-detail.md",
  json: "reports/contributor-detail.json"
}, null, 2));
