import fs from "node:fs";

const books = JSON.parse(fs.readFileSync("book-lineage/data/books.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("book-lineage/data/ratings.json", "utf8"));

const bookById = new Map(books.map((book) => [book.id, book]));

const weights = {
  authors: 9,
  publishers: 5,
  imprints: 5,
  editors: 4,
  translators: 4,
  genres: 5,
  themes: 6,
  modes: 5
};

const signals = new Map();

for (const rating of ratings) {
  const book = bookById.get(rating.bookId);
  if (!book) throw new Error(`Missing book: ${rating.bookId}`);

  for (const [category, weight] of Object.entries(weights)) {
    for (const value of book[category] ?? []) {
      const key = `${category}:${value}`;
      signals.set(key, (signals.get(key) ?? 0) + weight * (rating.rating / 5));
    }
  }
}

const profile = [...signals.entries()]
  .map(([key, score]) => {
    const [category, value] = key.split(":");
    return {
      category,
      value,
      score: Math.round(score * 10) / 10
    };
  })
  .sort((a, b) => b.score - a.score || a.value.localeCompare(b.value));

const lines = ["# Book Lineage Profile", "", "## Strongest signals", ""];

for (const signal of profile.slice(0, 20)) {
  lines.push(`- **${signal.value}** via ${signal.category}; score ${signal.score.toFixed(1)}`);
}

fs.writeFileSync("book-lineage/reports/profile.json", JSON.stringify(profile, null, 2) + "\n");
fs.writeFileSync("book-lineage/reports/profile.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  signals: profile.length,
  report: "book-lineage/reports/profile.md",
  json: "book-lineage/reports/profile.json"
}, null, 2));
