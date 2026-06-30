import fs from "node:fs";

const recommendations = JSON.parse(fs.readFileSync("book-lineage/reports/recommendations.json", "utf8"));
const next = recommendations[0] ?? null;

if (!next) {
  console.log(JSON.stringify({ ok: true, next: null }, null, 2));
  process.exit(0);
}

const output = {
  ok: true,
  bookId: next.bookId,
  title: next.title,
  year: next.year,
  authors: next.authors,
  confidence: next.confidence,
  score: next.score,
  strongestSignal: next.reasons[0] ?? null
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(output, null, 2));
} else {
  console.log(`${output.title} (${output.year})`);
  console.log(`Authors: ${output.authors.join(", ")}`);
  console.log(`Score: ${output.score.toFixed(1)}`);
  console.log(`Confidence: ${output.confidence}`);
  if (output.strongestSignal) {
    console.log(`Strongest signal: ${output.strongestSignal.value} via ${output.strongestSignal.category}`);
  }
}
