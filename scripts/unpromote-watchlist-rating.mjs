import fs from "node:fs";


function appendUniqueNote(notes, fragment) {
  const current = notes ?? "";
  const fragmentsToRemove = [
    "Rated 4/5.",
    "Rating 4/5 removed; returned to candidate status."
  ];

  const cleaned = fragmentsToRemove.reduce(
    (text, value) => text.split(value).join(""),
    current
  ).replace(/\s+/g, " ").trim();

  return `${cleaned} ${fragment}`.trim();
}

const filmId = process.argv[2];

if (!filmId) {
  throw new Error("Usage: node scripts/unpromote-watchlist-rating.mjs <filmId>");
}

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("data/ratings.json", "utf8"));
const watchlist = JSON.parse(fs.readFileSync("data/watchlist.json", "utf8"));
const activityLogPath = "data/activity-log.json";
const activityLog = fs.existsSync(activityLogPath)
  ? JSON.parse(fs.readFileSync(activityLogPath, "utf8"))
  : [];

const film = films.find((entry) => entry.id === filmId);
if (!film) {
  throw new Error(`Missing film: ${filmId}`);
}

const rating = ratings.find((entry) => entry.filmId === filmId);
if (!rating) {
  throw new Error(`Film is not rated: ${filmId}`);
}

const nextRatings = ratings.filter((entry) => entry.filmId !== filmId);

const watchlistEntry = watchlist.find((entry) => entry.filmId === filmId);
if (!watchlistEntry) {
  watchlist.push({
    filmId,
    status: "candidate",
    source: "Creative Lineage correction",
    notes: `Rating ${rating.rating}/5 removed; returned to candidate status.`
  });
} else {
  watchlistEntry.status = "candidate";
  watchlistEntry.notes = watchlistEntry.notes
    .replace(/\s*Rated \d(?:\.\d)?\/5\./g, "")
    .trim();

  watchlistEntry.notes = `${watchlistEntry.notes} Rating ${rating.rating}/5 removed; returned to candidate status.`.trim();
}

nextRatings.sort((a, b) => a.filmId.localeCompare(b.filmId));
watchlist.sort((a, b) => a.filmId.localeCompare(b.filmId));

activityLog.push({
  ts: new Date().toISOString(),
  action: "unpromote-watchlist-rating",
  filmId,
  title: film.title,
  removedRating: rating.rating,
  previousStatus: "rated",
  nextStatus: "candidate"
});

fs.writeFileSync("data/ratings.json", JSON.stringify(nextRatings, null, 2) + "\n");
fs.writeFileSync("data/watchlist.json", JSON.stringify(watchlist, null, 2) + "\n");
fs.writeFileSync(activityLogPath, JSON.stringify(activityLog, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  unpromoted: filmId,
  title: film.title,
  removedRating: rating.rating
}, null, 2));
