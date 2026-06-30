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
const ratingValue = Number(process.argv[3]);

if (!filmId) {
  throw new Error("Usage: node scripts/promote-watchlist-rating.mjs <filmId> <rating>");
}

if (!Number.isFinite(ratingValue) || ratingValue < 1 || ratingValue > 5) {
  throw new Error("Rating must be a number from 1 to 5.");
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

if (ratings.some((entry) => entry.filmId === filmId)) {
  throw new Error(`Film already rated: ${filmId}`);
}

const watchlistEntry = watchlist.find((entry) => entry.filmId === filmId);
if (!watchlistEntry) {
  throw new Error(`Film is not on watchlist: ${filmId}`);
}

watchlistEntry.status = "rated";
watchlistEntry.notes = `${watchlistEntry.notes} Rated ${ratingValue}/5.`;

ratings.push({
  filmId,
  rating: ratingValue
});

ratings.sort((a, b) => a.filmId.localeCompare(b.filmId));
watchlist.sort((a, b) => a.filmId.localeCompare(b.filmId));

activityLog.push({
  ts: new Date().toISOString(),
  action: "promote-watchlist-rating",
  filmId,
  title: film.title,
  rating: ratingValue,
  previousStatus: watchlistEntry.status === "rated" ? "candidate" : watchlistEntry.status,
  nextStatus: "rated"
});

fs.writeFileSync("data/ratings.json", JSON.stringify(ratings, null, 2) + "\n");
fs.writeFileSync("data/watchlist.json", JSON.stringify(watchlist, null, 2) + "\n");
fs.writeFileSync(activityLogPath, JSON.stringify(activityLog, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  promoted: filmId,
  title: film.title,
  rating: ratingValue
}, null, 2));
