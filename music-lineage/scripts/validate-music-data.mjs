import fs from "node:fs";

const releases = JSON.parse(fs.readFileSync("music-lineage/data/releases.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("music-lineage/data/ratings.json", "utf8"));

const releaseIds = new Set();

for (const release of releases) {
  if (!release.id || !release.title || !release.year) {
    throw new Error(`Invalid release record: ${JSON.stringify(release)}`);
  }

  if (releaseIds.has(release.id)) {
    throw new Error(`Duplicate release id: ${release.id}`);
  }

  releaseIds.add(release.id);
}

for (const rating of ratings) {
  if (!releaseIds.has(rating.releaseId)) {
    throw new Error(`Rating references unknown release: ${rating.releaseId}`);
  }

  if (!Number.isFinite(rating.rating) || rating.rating < 0 || rating.rating > 5) {
    throw new Error(`Invalid rating for ${rating.releaseId}`);
  }
}

console.log(JSON.stringify({
  ok: true,
  releases: releases.length,
  ratings: ratings.length
}, null, 2));
