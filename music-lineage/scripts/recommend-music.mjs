import fs from "node:fs";

const releases = JSON.parse(fs.readFileSync("music-lineage/data/releases.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("music-lineage/data/ratings.json", "utf8"));
const profile = JSON.parse(fs.readFileSync("music-lineage/reports/profile.json", "utf8"));

const ratedIds = new Set(ratings.map((rating) => rating.releaseId));
const signalByKey = new Map(profile.map((signal) => [`${signal.category}:${signal.value}`, signal.score]));

const categories = [
  "labels",
  "producers",
  "songwriters",
  "engineers",
  "mixers",
  "masteringEngineers",
  "genres",
  "moods"
];

function round1(value) {
  return Math.round(value * 10) / 10;
}

function confidence(score, reasonCount) {
  if (score >= 45 && reasonCount >= 5) return "A";
  if (score >= 30 && reasonCount >= 4) return "B";
  if (score >= 15 && reasonCount >= 2) return "C";
  if (score > 0) return "D";
  return "Low";
}

const recommendations = releases
  .filter((release) => !ratedIds.has(release.id))
  .map((release) => {
    const reasons = [];
    let score = 0;

    for (const category of categories) {
      for (const value of release[category] ?? []) {
        const signal = signalByKey.get(`${category}:${value}`) ?? 0;
        if (signal > 0) {
          score += signal;
          reasons.push({ category, value, signalScore: round1(signal) });
        }
      }
    }

    return {
      releaseId: release.id,
      title: release.title,
      year: release.year,
      artists: release.artists,
      score: round1(score),
      confidence: confidence(score, reasons.length),
      reasons: reasons.sort((a, b) => b.signalScore - a.signalScore)
    };
  })
  .filter((release) => release.score > 0)
  .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

const lines = ["# Music Lineage Recommendations", ""];

for (const release of recommendations) {
  lines.push(`## ${release.title} (${release.year})`);
  lines.push("");
  lines.push(`Artists: **${release.artists.join(", ")}**`);
  lines.push(`Confidence: **${release.confidence}**`);
  lines.push(`Score: **${release.score.toFixed(1)}**`);
  lines.push("");
  lines.push("Reasons:");
  for (const reason of release.reasons.slice(0, 8)) {
    lines.push(`- ${reason.value} via ${reason.category}; signal ${reason.signalScore.toFixed(1)}`);
  }
  lines.push("");
}

fs.writeFileSync("music-lineage/reports/recommendations.json", JSON.stringify(recommendations, null, 2) + "\n");
fs.writeFileSync("music-lineage/reports/recommendations.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  recommendations: recommendations.length,
  report: "music-lineage/reports/recommendations.md",
  json: "music-lineage/reports/recommendations.json"
}, null, 2));
