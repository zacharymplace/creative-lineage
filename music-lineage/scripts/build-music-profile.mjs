import fs from "node:fs";

const releases = JSON.parse(fs.readFileSync("music-lineage/data/releases.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("music-lineage/data/ratings.json", "utf8"));

const releaseById = new Map(releases.map((release) => [release.id, release]));

const weights = {
  labels: 5,
  producers: 7,
  songwriters: 8,
  engineers: 4,
  mixers: 4,
  masteringEngineers: 3,
  genres: 5,
  moods: 4
};

const signals = new Map();

for (const rating of ratings) {
  const release = releaseById.get(rating.releaseId);
  if (!release) throw new Error(`Missing release: ${rating.releaseId}`);

  for (const [category, weight] of Object.entries(weights)) {
    for (const value of release[category] ?? []) {
      const key = `${category}:${value}`;
      signals.set(key, (signals.get(key) ?? 0) + weight * (rating.rating / 5));
    }
  }
}

const profile = [...signals.entries()]
  .map(([key, score]) => {
    const [category, value] = key.split(":");
    return {
      category,
      value,
      score: Math.round(score * 10) / 10
    };
  })
  .sort((a, b) => b.score - a.score || a.value.localeCompare(b.value));

const lines = ["# Music Lineage Profile", "", "## Strongest signals", ""];

for (const signal of profile.slice(0, 20)) {
  lines.push(`- **${signal.value}** via ${signal.category}; score ${signal.score.toFixed(1)}`);
}

fs.writeFileSync("music-lineage/reports/profile.json", JSON.stringify(profile, null, 2) + "\n");
fs.writeFileSync("music-lineage/reports/profile.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  signals: profile.length,
  report: "music-lineage/reports/profile.md",
  json: "music-lineage/reports/profile.json"
}, null, 2));
