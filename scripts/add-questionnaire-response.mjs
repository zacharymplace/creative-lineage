import fs from "node:fs";

const [
  filmId,
  overallRatingRaw,
  directionRaw,
  writingRaw,
  cinematographyRaw,
  editingRaw,
  scoreSoundRaw,
  actingCastingRaw,
  productionDesignRaw,
  ...noteParts
] = process.argv.slice(2);

if (!filmId) {
  throw new Error(
    "Usage: node scripts/add-questionnaire-response.mjs <film-id> <overall> <direction> <writing> <cinematography> <editing> <scoreSound> <actingCasting> <productionDesign> <notes>"
  );
}

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const film = films.find((entry) => entry.id === filmId);

if (!film) {
  throw new Error(`Unknown film: ${filmId}`);
}

function score(value, label) {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0 || number > 5) {
    throw new Error(`Invalid ${label}: expected 0-5.`);
  }

  return number;
}

const response = {
  filmId,
  watchedAt: new Date().toISOString().slice(0, 10),
  overallRating: score(overallRatingRaw, "overallRating"),
  contributorSignals: {
    direction: score(directionRaw, "direction"),
    writing: score(writingRaw, "writing"),
    cinematography: score(cinematographyRaw, "cinematography"),
    editing: score(editingRaw, "editing"),
    scoreSound: score(scoreSoundRaw, "scoreSound"),
    actingCasting: score(actingCastingRaw, "actingCasting"),
    productionDesign: score(productionDesignRaw, "productionDesign")
  },
  notes: noteParts.join(" ").trim()
};

if (!response.notes) {
  throw new Error("Notes are required.");
}

fs.mkdirSync("data/questionnaires", { recursive: true });
fs.writeFileSync(`data/questionnaires/${filmId}.json`, JSON.stringify(response, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  filmId,
  title: film.title,
  path: `data/questionnaires/${filmId}.json`
}, null, 2));
