import fs from "node:fs";

const books = JSON.parse(fs.readFileSync("book-lineage/data/books.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("book-lineage/data/ratings.json", "utf8"));
const profile = JSON.parse(fs.readFileSync("book-lineage/reports/profile.json", "utf8"));

const ratedIds = new Set(ratings.map((rating) => rating.bookId));
const signalByKey = new Map(profile.map((signal) => [`${signal.category}:${signal.value}`, signal.score]));

const categories = [
  "authors",
  "publishers",
  "imprints",
  "editors",
  "translators",
  "genres",
  "themes",
  "modes"
];

function round1(value) {
  return Math.round(value * 10) / 10;
}

function confidence(score, reasonCount) {
  if (score >= 50 && reasonCount >= 6) return "A";
  if (score >= 30 && reasonCount >= 4) return "B";
  if (score >= 15 && reasonCount >= 2) return "C";
  if (score > 0) return "D";
  return "Low";
}

const recommendations = books
  .filter((book) => !ratedIds.has(book.id))
  .map((book) => {
    const reasons = [];
    let score = 0;

    for (const category of categories) {
      for (const value of book[category] ?? []) {
        const signal = signalByKey.get(`${category}:${value}`) ?? 0;
        if (signal > 0) {
          score += signal;
          reasons.push({ category, value, signalScore: round1(signal) });
        }
      }
    }

    return {
      bookId: book.id,
      title: book.title,
      year: book.year,
      authors: book.authors,
      score: round1(score),
      confidence: confidence(score, reasons.length),
      reasons: reasons.sort((a, b) => b.signalScore - a.signalScore)
    };
  })
  .filter((book) => book.score > 0)
  .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

const lines = ["# Book Lineage Recommendations", ""];

for (const book of recommendations) {
  lines.push(`## ${book.title} (${book.year})`);
  lines.push("");
  lines.push(`Authors: **${book.authors.join(", ")}**`);
  lines.push(`Confidence: **${book.confidence}**`);
  lines.push(`Score: **${book.score.toFixed(1)}**`);
  lines.push("");
  lines.push("Reasons:");
  for (const reason of book.reasons.slice(0, 8)) {
    lines.push(`- ${reason.value} via ${reason.category}; signal ${reason.signalScore.toFixed(1)}`);
  }
  lines.push("");
}

fs.writeFileSync("book-lineage/reports/recommendations.json", JSON.stringify(recommendations, null, 2) + "\n");
fs.writeFileSync("book-lineage/reports/recommendations.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  recommendations: recommendations.length,
  report: "book-lineage/reports/recommendations.md",
  json: "book-lineage/reports/recommendations.json"
}, null, 2));
