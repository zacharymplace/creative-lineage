import fs from "node:fs";

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("data/ratings.json", "utf8"));

const requiredArrayFields = [
  "productionCompanies",
  "producers",
  "directors",
  "writers",
  "cinematographers",
  "editors",
  "composers",
  "tags"
];

const ids = new Set();

for (const film of films) {
  if (!film.id || !film.title || !film.year) {
    throw new Error(`Invalid film record: ${JSON.stringify(film)}`);
  }

  if (ids.has(film.id)) {
    throw new Error(`Duplicate film id: ${film.id}`);
  }

  ids.add(film.id);

  for (const field of requiredArrayFields) {
    if (!Array.isArray(film[field])) {
      throw new Error(`${film.id} missing array field: ${field}`);
    }
  }
}

for (const rating of ratings) {
  if (!ids.has(rating.filmId)) {
    throw new Error(`Rating references missing film: ${rating.filmId}`);
  }

  if (typeof rating.rating !== "number" || rating.rating < 1 || rating.rating > 5) {
    throw new Error(`Invalid rating for ${rating.filmId}`);
  }
}


const watchlistPath = "data/watchlist.json";

if (fs.existsSync(watchlistPath)) {
  const watchlist = JSON.parse(fs.readFileSync(watchlistPath, "utf8"));

  for (const item of watchlist) {
    if (!ids.has(item.filmId)) {
      throw new Error(`Watchlist references missing film: ${item.filmId}`);
    }

    if (!["candidate", "watched", "rejected", "rated"].includes(item.status)) {
      throw new Error(`Invalid watchlist status for ${item.filmId}: ${item.status}`);
    }
  }
}

console.log(JSON.stringify({
  ok: true,
  films: films.length,
  ratings: ratings.length
}, null, 2));
