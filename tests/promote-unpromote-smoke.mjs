import fs from "node:fs";
import { execFileSync } from "node:child_process";

const ratingsPath = "data/ratings.json";
const watchlistPath = "data/watchlist.json";
const activityPath = "data/activity-log.json";

const originalRatings = fs.readFileSync(ratingsPath, "utf8");
const originalWatchlist = fs.readFileSync(watchlistPath, "utf8");
const originalActivity = fs.readFileSync(activityPath, "utf8");

function countSentence(text, sentence) {
  return text
    .split(".")
    .map((part) => `${part.trim()}.`)
    .filter((part) => part === sentence).length;
}

try {
  const ratings = JSON.parse(originalRatings);
  const isRated = ratings.some((entry) => entry.filmId === "civil-war-2024");

  if (isRated) {
    execFileSync("node", ["scripts/unpromote-watchlist-rating.mjs", "civil-war-2024"], { stdio: "inherit" });
  }

  execFileSync("node", ["scripts/promote-watchlist-rating.mjs", "civil-war-2024", "4"], { stdio: "inherit" });
  execFileSync("node", ["scripts/unpromote-watchlist-rating.mjs", "civil-war-2024"], { stdio: "inherit" });
  execFileSync("node", ["scripts/promote-watchlist-rating.mjs", "civil-war-2024", "4"], { stdio: "inherit" });
  execFileSync("node", ["scripts/unpromote-watchlist-rating.mjs", "civil-war-2024"], { stdio: "inherit" });

  const watchlist = JSON.parse(fs.readFileSync(watchlistPath, "utf8"));
  const civilWar = watchlist.find((entry) => entry.filmId === "civil-war-2024");

  if (countSentence(civilWar.notes, "Rated 4/5.") !== 1) {
    throw new Error("Expected rated note fragment exactly once.");
  }

  if (countSentence(civilWar.notes, "Rating 4/5 removed; returned to candidate status.") !== 1) {
    throw new Error("Expected unpromote note fragment exactly once.");
  }

  console.log("PASS: promote/unpromote smoke test passed.");
} finally {
  fs.writeFileSync(ratingsPath, originalRatings);
  fs.writeFileSync(watchlistPath, originalWatchlist);
  fs.writeFileSync(activityPath, originalActivity);
}
