import fs from "node:fs";

const registry = JSON.parse(fs.readFileSync("interest-lanes/games/data/registry.json", "utf8"));

const signalScores = new Map();

for (const game of registry.played) {
  for (const signal of game.signals ?? []) {
    signalScores.set(signal, (signalScores.get(signal) ?? 0) + game.rating);
  }
}

const topSignals = [...signalScores.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .slice(0, 10)
  .map(([signal, score]) => ({ signal, score: Number(score.toFixed(2)) }));

const status = {
  ok: true,
  counts: {
    played: registry.played.length,
    candidates: registry.candidates.length,
    signals: signalScores.size
  },
  topSignals,
  nextCandidate: registry.candidates[0] ?? null
};

const lines = [
  "# Games Lane Status",
  "",
  `- Played games: **${status.counts.played}**`,
  `- Candidate games: **${status.counts.candidates}**`,
  `- Signals: **${status.counts.signals}**`,
  "",
  "## Next candidate",
  ""
];

if (status.nextCandidate) {
  lines.push(`**${status.nextCandidate.title} (${status.nextCandidate.year})**`);
  lines.push("");
  lines.push(status.nextCandidate.reason);
} else {
  lines.push("No game candidate available.");
}

lines.push("", "## Top signals", "");

for (const item of topSignals) {
  lines.push(`- **${item.signal}** — ${item.score}`);
}

fs.mkdirSync("interest-lanes/games/reports", { recursive: true });
fs.writeFileSync("interest-lanes/games/reports/status.json", JSON.stringify(status, null, 2) + "\n");
fs.writeFileSync("interest-lanes/games/reports/status.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "interest-lanes/games/reports/status.md",
  json: "interest-lanes/games/reports/status.json",
  played: status.counts.played,
  candidates: status.counts.candidates
}, null, 2));
