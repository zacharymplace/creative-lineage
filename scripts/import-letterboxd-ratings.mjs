import fs from "node:fs";

const csvPath = process.argv[2];

if (!csvPath) {
  throw new Error("Usage: node scripts/import-letterboxd-ratings.mjs <ratings-csv-path>");
}

if (!fs.existsSync(csvPath)) {
  throw new Error(`CSV not found: ${csvPath}`);
}

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const filmByTitleYear = new Map(
  films.map((film) => [`${film.title.toLowerCase()}::${film.year}`, film])
);

function parseCsvLine(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (const char of line) {
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current);
  return cells.map((cell) => cell.trim());
}

const lines = fs.readFileSync(csvPath, "utf8").trim().split(/\r?\n/);
const headers = parseCsvLine(lines[0]);

const rows = lines.slice(1).map((line) => {
  const cells = parseCsvLine(line);
  return Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""]));
});

const preview = rows.map((row) => {
  const title = row.Name;
  const year = Number(row.Year);
  const rating = Number(row.Rating);
  const film = filmByTitleYear.get(`${title.toLowerCase()}::${year}`);

  return {
    source: "letterboxd",
    title,
    year,
    rating,
    uri: row["Letterboxd URI"],
    matched: Boolean(film),
    filmId: film?.id ?? null,
    normalizedRating: Number.isFinite(rating) ? rating : null
  };
});

const linesOut = ["# Letterboxd Import Preview", ""];

for (const item of preview) {
  linesOut.push(`## ${item.title} (${item.year})`);
  linesOut.push("");
  linesOut.push(`Matched: **${item.matched ? "yes" : "no"}**`);
  linesOut.push(`Film ID: **${item.filmId ?? "unmatched"}**`);
  linesOut.push(`Rating: **${item.normalizedRating ?? "invalid"}**`);
  linesOut.push("");
}

fs.writeFileSync("reports/letterboxd-import-preview.json", JSON.stringify(preview, null, 2) + "\n");
fs.writeFileSync("reports/letterboxd-import-preview.md", linesOut.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  rows: preview.length,
  matched: preview.filter((item) => item.matched).length,
  unmatched: preview.filter((item) => !item.matched).length,
  report: "reports/letterboxd-import-preview.md",
  json: "reports/letterboxd-import-preview.json"
}, null, 2));
