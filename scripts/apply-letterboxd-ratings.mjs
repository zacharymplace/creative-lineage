import fs from "node:fs";

const previewPath = process.argv[2] ?? "reports/letterboxd-import-preview.json";
const confirmFlag = process.argv[3];

if (confirmFlag !== "--confirm") {
  throw new Error("Refusing to mutate data without --confirm.");
}

if (!fs.existsSync(previewPath)) {
  throw new Error(`Preview not found: ${previewPath}`);
}

const preview = JSON.parse(fs.readFileSync(previewPath, "utf8"));
const ratings = JSON.parse(fs.readFileSync("data/ratings.json", "utf8"));

const ratingByFilmId = new Map(ratings.map((entry) => [entry.filmId, entry]));

const applied = [];

for (const item of preview) {
  if (!item.matched || !item.filmId || item.normalizedRating === null) {
    continue;
  }

  const normalizedRating = Math.round(item.normalizedRating);

  if (normalizedRating < 1 || normalizedRating > 5) {
    continue;
  }

  if (ratingByFilmId.has(item.filmId)) {
    ratingByFilmId.get(item.filmId).rating = normalizedRating;
  } else {
    ratings.push({
      filmId: item.filmId,
      rating: normalizedRating
    });
  }

  applied.push({
    filmId: item.filmId,
    title: item.title,
    sourceRating: item.normalizedRating,
    appliedRating: normalizedRating
  });
}

ratings.sort((a, b) => a.filmId.localeCompare(b.filmId));

fs.writeFileSync("data/ratings.json", JSON.stringify(ratings, null, 2) + "\n");
fs.writeFileSync("reports/letterboxd-apply-result.json", JSON.stringify(applied, null, 2) + "\n");

const lines = ["# Letterboxd Apply Result", ""];

for (const item of applied) {
  lines.push(`## ${item.title}`);
  lines.push("");
  lines.push(`Film ID: **${item.filmId}**`);
  lines.push(`Source rating: **${item.sourceRating}**`);
  lines.push(`Applied rating: **${item.appliedRating}**`);
  lines.push("");
}

fs.writeFileSync("reports/letterboxd-apply-result.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  applied: applied.length,
  report: "reports/letterboxd-apply-result.md",
  json: "reports/letterboxd-apply-result.json"
}, null, 2));
