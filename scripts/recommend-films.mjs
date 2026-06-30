import fs from "node:fs";

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("data/ratings.json", "utf8"));
const questionnaireReport = fs.existsSync("reports/questionnaires/post-watch-report.json")
  ? JSON.parse(fs.readFileSync("reports/questionnaires/post-watch-report.json", "utf8"))
  : { aggregate: {} };

const questionnaireBoost = Math.round(
  Object.values(questionnaireReport.aggregate ?? {})
    .reduce((sum, value) => sum + Number(value || 0), 0) * 10
) / 10;

const filmById = new Map(films.map((film) => [film.id, film]));
const ratedIds = new Set(ratings.map((rating) => rating.filmId));

const weights = {
  productionCompanies: 5,
  producers: 7,
  directors: 9,
  writers: 8,
  cinematographers: 6,
  editors: 5,
  composers: 5,
  tags: 2
};

const lineageCategories = new Set([
  "productionCompanies",
  "producers",
  "directors",
  "writers",
  "cinematographers",
  "editors",
  "composers"
]);

const tasteSignals = new Map();

for (const rating of ratings) {
  const film = filmById.get(rating.filmId);
  if (!film) throw new Error(`Missing film: ${rating.filmId}`);

  for (const [category, weight] of Object.entries(weights)) {
    for (const value of film[category] ?? []) {
      const key = `${category}:${value}`;
      tasteSignals.set(key, (tasteSignals.get(key) ?? 0) + weight * (rating.rating / 5));
    }
  }
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function confidenceGrade(score, lineageReasonCount) {
  if (score >= 75 && lineageReasonCount >= 6) return "A";
  if (score >= 50 && lineageReasonCount >= 4) return "B";
  if (score >= 30 && lineageReasonCount >= 2) return "C";
  if (score >= 15 && lineageReasonCount >= 1) return "D";
  return "Low";
}

const recommendations = films
  .filter((film) => !ratedIds.has(film.id))
  .map((film) => {
    let lineageScore = 0;
    let tagScore = 0;
    const lineageReasons = [];
    const tagReasons = [];

    for (const category of Object.keys(weights)) {
      for (const value of film[category] ?? []) {
        const signalScore = tasteSignals.get(`${category}:${value}`) ?? 0;

        if (signalScore > 0) {
          const reason = { category, value, signalScore };

          if (lineageCategories.has(category)) {
            lineageScore += signalScore;
            lineageReasons.push({ ...reason, signalScore: round1(reason.signalScore) });
          } else {
            tagScore += signalScore;
            tagReasons.push({ ...reason, signalScore: round1(reason.signalScore) });
          }
        }
      }
    }

    const totalScore = lineageScore + tagScore * 0.5 + questionnaireBoost * 0.1;

    return {
      title: film.title,
      year: film.year,
      lineageScore: round1(lineageScore),
      tagScore: round1(tagScore),
      questionnaireBoost: round1(questionnaireBoost),
      totalScore: round1(totalScore),
      confidence: confidenceGrade(totalScore, lineageReasons.length),
      lineageReasons: lineageReasons.sort((a, b) => b.signalScore - a.signalScore),
      tagReasons: tagReasons.sort((a, b) => b.signalScore - a.signalScore)
    };
  })
  .filter((film) => film.totalScore > 0)
  .sort((a, b) => b.totalScore - a.totalScore || a.title.localeCompare(b.title));

const lines = ["# Creative Lineage Recommendations", ""];

if (recommendations.length === 0) {
  lines.push("No recommendations yet. Add more unrated films to `data/films.json`.");
} else {
  for (const film of recommendations) {
    lines.push(`## ${film.title} (${film.year})`);
    lines.push("");
    lines.push(`Confidence: **${film.confidence}**`);
    lines.push(`Total score: **${film.totalScore.toFixed(1)}**`);
    lines.push(`Lineage score: **${film.lineageScore.toFixed(1)}**`);
    lines.push(`Tag score: **${film.tagScore.toFixed(1)}**`);
    lines.push(`Questionnaire boost: **${film.questionnaireBoost.toFixed(1)}**`);
    lines.push("");
    lines.push("Lineage reasons:");
    for (const reason of film.lineageReasons.slice(0, 8)) {
      lines.push(`- ${reason.value} via ${reason.category}; signal ${reason.signalScore.toFixed(1)}`);
    }

    if (film.tagReasons.length > 0) {
      lines.push("");
      lines.push("Taste-tag reasons:");
      for (const reason of film.tagReasons.slice(0, 5)) {
        lines.push(`- ${reason.value}; signal ${reason.signalScore.toFixed(1)}`);
      }
    }

    lines.push("");
  }
}

fs.writeFileSync("reports/recommendations.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/recommendations.json", JSON.stringify(recommendations, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  recommendations: recommendations.length,
  report: "reports/recommendations.md",
  json: "reports/recommendations.json"
}, null, 2));
