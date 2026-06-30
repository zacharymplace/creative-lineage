import fs from "node:fs";
import { execFileSync } from "node:child_process";

const ratingsPath = "data/ratings.json";
const watchlistPath = "data/watchlist.json";
const activityPath = "data/activity-log.json";

const originalRatings = fs.readFileSync(ratingsPath, "utf8");
const originalWatchlist = fs.readFileSync(watchlistPath, "utf8");
const originalActivity = fs.readFileSync(activityPath, "utf8");

try {
  const ratings = JSON.parse(originalRatings);
  const isRated = ratings.some((entry) => entry.filmId === "civil-war-2024");

  if (isRated) {
    execFileSync("node", ["scripts/unpromote-watchlist-rating.mjs", "civil-war-2024"], {
      stdio: "inherit"
    });
  }

  execFileSync("node", ["scripts/promote-watchlist-rating.mjs", "civil-war-2024", "4"], {
    stdio: "inherit"
  });

  const nextRatings = JSON.parse(fs.readFileSync(ratingsPath, "utf8"));
  const promoted = nextRatings.find((entry) => entry.filmId === "civil-war-2024");

  if (!promoted || promoted.rating !== 4) {
    throw new Error("Expected Civil War to be promoted with rating 4.");
  }

  execFileSync("node", ["scripts/unpromote-watchlist-rating.mjs", "civil-war-2024"], {
    stdio: "inherit"
  });

  const finalRatings = JSON.parse(fs.readFileSync(ratingsPath, "utf8"));

  if (finalRatings.some((entry) => entry.filmId === "civil-war-2024")) {
    throw new Error("Expected Civil War rating to be removed after unpromote.");
  }


  execFileSync("node", ["scripts/promote-watchlist-rating.mjs", "civil-war-2024", "4"], {
    stdio: "inherit"
  });

  execFileSync("node", ["scripts/promote-watchlist-rating.mjs", "civil-war-2024", "4"], {
    stdio: "inherit"
  });

  const repeatedWatchlist = JSON.parse(fs.readFileSync(watchlistPath, "utf8"));
  const repeatedCivilWar = repeatedWatchlist.find((entry) => entry.filmId === "civil-war-2024");
  const ratedFragment = "Rated 4/5.";
  const ratedCount = (repeatedCivilWar.notes.match(new RegExp(ratedFragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) ?? []).length;

  if (ratedCount !== 1) {
    throw new Error(`Expected rated note fragment once, found ${ratedCount}.`);
  }

  execFileSync("node", ["scripts/unpromote-watchlist-rating.mjs", "civil-war-2024"], {
    stdio: "inherit"
  });

  execFileSync("node", ["scripts/unpromote-watchlist-rating.mjs", "civil-war-2024"], {
    stdio: "inherit"
  });

  const repeatedUnpromoteWatchlist = JSON.parse(fs.readFileSync(watchlistPath, "utf8"));
  const repeatedUnpromoteCivilWar = repeatedUnpromoteWatchlist.find((entry) => entry.filmId === "civil-war-2024");
  const unpromoteFragment = "Rating 4/5 removed; returned to candidate status.";
  const unpromoteCount = (repeatedUnpromoteCivilWar.notes.match(new RegExp(unpromoteFragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) ?? []).length;

  if (unpromoteCount !== 1) {
    throw new Error(`Expected unpromote note fragment once, found ${unpromoteCount}.`);
  }

  console.log("PASS: promote/unpromote smoke test passed.");
} finally {
  fs.writeFileSync(ratingsPath, originalRatings);
  fs.writeFileSync(watchlistPath, originalWatchlist);
  fs.writeFileSync(activityPath, originalActivity);
}
