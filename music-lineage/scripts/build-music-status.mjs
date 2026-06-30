import fs from "node:fs";

const releases = JSON.parse(fs.readFileSync("music-lineage/data/releases.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("music-lineage/data/ratings.json", "utf8"));

const ratedIds = new Set(ratings.map((rating) => rating.releaseId));
const unrated = releases.filter((release) => !ratedIds.has(release.id));

const status = {
  ok: true,
  releases: releases.length,
  ratings: ratings.length,
  unrated: unrated.length,
  strongestLane: "label / producer / songwriter lineage"
};

const lines = [
  "# Music Lineage Status",
  "",
  `- Releases: **${status.releases}**`,
  `- Ratings: **${status.ratings}**`,
  `- Unrated releases: **${status.unrated}**`,
  `- Strongest lane: **${status.strongestLane}**`
];

fs.writeFileSync("music-lineage/reports/status.json", JSON.stringify(status, null, 2) + "\n");
fs.writeFileSync("music-lineage/reports/status.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "music-lineage/reports/status.md",
  json: "music-lineage/reports/status.json"
}, null, 2));
