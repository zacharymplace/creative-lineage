import fs from "node:fs";

const registry = JSON.parse(
  fs.readFileSync("interest-lanes/places/data/registry.json", "utf8")
);

const signalCounts = new Map();

for (const place of registry.played) {
  for (const signal of place.signals ?? []) {
    signalCounts.set(signal, (signalCounts.get(signal) ?? 0) + 1);
  }
}

const topSignals = [...signalCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([signal, score]) => ({ signal, score }));

const status = {
  ok: true,
  generatedAt: new Date().toISOString(),
  counts: {
    visited: registry.played.length,
    candidates: registry.candidates.length,
    signals: topSignals.length
  },
  nextCandidate: registry.candidates[0],
  topSignals
};

const lines = [
  "# Places / Weekend Trips Lane Status",
  "",
  `- Visited: **${status.counts.visited}**`,
  `- Candidates: **${status.counts.candidates}**`,
  `- Signals: **${status.counts.signals}**`,
  "",
  "## Next candidate",
  "",
  `**${status.nextCandidate.title}**`,
  "",
  status.nextCandidate.reason,
  "",
  "## Top signals",
  ""
];

for (const item of topSignals) {
  lines.push(`- **${item.signal}** — ${item.score}`);
}

fs.mkdirSync("interest-lanes/places/reports", { recursive: true });

fs.writeFileSync(
  "interest-lanes/places/reports/status.json",
  JSON.stringify(status, null, 2) + "\n"
);

fs.writeFileSync(
  "interest-lanes/places/reports/status.md",
  lines.join("\n") + "\n"
);

console.log(JSON.stringify({
  ok: true,
  report: "interest-lanes/places/reports/status.md",
  json: "interest-lanes/places/reports/status.json",
  visited: status.counts.visited,
  candidates: status.counts.candidates
}, null, 2));
