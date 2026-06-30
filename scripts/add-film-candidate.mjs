import fs from "node:fs";

const inputPath = process.argv[2];

if (!inputPath) {
  throw new Error("Usage: node scripts/add-film-candidate.mjs <candidate-json-path>");
}

if (!fs.existsSync(inputPath)) {
  throw new Error(`Input file not found: ${inputPath}`);
}

const candidate = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const watchlist = JSON.parse(fs.readFileSync("data/watchlist.json", "utf8"));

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

if (!candidate.id || !candidate.title || !candidate.year) {
  throw new Error("Candidate must include id, title, and year.");
}

if (films.some((film) => film.id === candidate.id)) {
  throw new Error(`Film already exists: ${candidate.id}`);
}

for (const field of requiredArrayFields) {
  if (!Array.isArray(candidate[field])) {
    throw new Error(`Candidate missing array field: ${field}`);
  }
}

films.push(candidate);
films.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));

if (!watchlist.some((entry) => entry.filmId === candidate.id)) {
  watchlist.push({
    filmId: candidate.id,
    status: "candidate",
    source: "Creative Lineage intake",
    notes: "Added through candidate intake."
  });
}

watchlist.sort((a, b) => a.filmId.localeCompare(b.filmId));

fs.writeFileSync("data/films.json", JSON.stringify(films, null, 2) + "\n");
fs.writeFileSync("data/watchlist.json", JSON.stringify(watchlist, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  added: candidate.id,
  title: candidate.title,
  year: candidate.year
}, null, 2));
