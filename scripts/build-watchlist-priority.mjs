import fs from "node:fs";

const read = (path, fallback = []) =>
  fs.existsSync(path)
    ? JSON.parse(fs.readFileSync(path, "utf8"))
    : fallback;

const watchlist = read("reports/watchlist.json");
const contributors = read("reports/contributor-index.json");
const profile = read("reports/lineage-profile.json");

const profileMap = new Map(
  profile.map((signal) => [`${signal.category}:${signal.name}`, signal.score])
);

const prioritized = watchlist
  .filter((item) => item.status === "candidate")
  .map((item) => {
    const contributorHits = contributors.filter((c) =>
      c.films.some((film) => film.id === item.filmId)
    );

    const strongestSignal = contributorHits
      .map((c) => ({
        name: c.name,
        role: c.label,
        score: profileMap.get(`${c.category}:${c.name}`) ?? 0
      }))
      .sort((a, b) => b.score - a.score)[0];

    return {
      ...item,
      strongestSignal,
      priorityScore:
        (item.totalScore ?? 0) +
        (strongestSignal?.score ?? 0)
    };
  })
  .sort((a, b) => b.priorityScore - a.priorityScore);

const lines = [
  "# Creative Lineage Watchlist Priority",
  "",
  "## Next films to watch",
  ""
];

for (const item of prioritized) {
  lines.push(`### ${item.title}`);
  lines.push("");
  lines.push(`Priority score: **${item.priorityScore.toFixed(1)}**`);
  lines.push(`Recommendation confidence: **${item.confidence}**`);

  if (item.strongestSignal) {
    lines.push(
      `Strongest lineage: **${item.strongestSignal.name}** (${item.strongestSignal.role})`
    );
  }

  lines.push("");
}

fs.writeFileSync(
  "reports/watchlist-priority.md",
  lines.join("\n") + "\n"
);

fs.writeFileSync(
  "reports/watchlist-priority.json",
  JSON.stringify(prioritized, null, 2) + "\n"
);

console.log(JSON.stringify({
  ok: true,
  candidates: prioritized.length,
  report: "reports/watchlist-priority.md",
  json: "reports/watchlist-priority.json"
}, null, 2));
