import fs from "node:fs";

const registry = JSON.parse(
  fs.readFileSync("interest-lanes/visual-culture/data/registry.json", "utf8")
);

const references = registry.references ?? [];
const candidates = registry.candidates ?? [];

const signalScores = new Map();

for (const ref of references) {
  for (const signal of ref.signals ?? []) {
    signalScores.set(signal, (signalScores.get(signal) ?? 0) + 1);
  }
}

const topSignals = [...signalScores.entries()]
  .map(([signal, score]) => ({ signal, score }))
  .sort((a, b) => b.score - a.score || a.signal.localeCompare(b.signal))
  .slice(0, 12);

const nextCandidate = candidates[0] ?? null;

const status = {
  ok: true,
  lane: "visual-culture",
  name: "Graphic Tees / Visual Culture",
  counts: {
    references: references.length,
    candidates: candidates.length,
    signals: signalScores.size
  },
  nextCandidate,
  topSignals
};

const lines = [
  "# Graphic Tees / Visual Culture Lane Status",
  "",
  `- References: **${status.counts.references}**`,
  `- Candidates: **${status.counts.candidates}**`,
  `- Signals: **${status.counts.signals}**`,
  "",
  "## Next candidate",
  ""
];

if (nextCandidate) {
  lines.push(`**${nextCandidate.title}**`);
  lines.push("");
  lines.push(nextCandidate.reason);
} else {
  lines.push("No candidate queued.");
}

lines.push("", "## Top signals", "");

for (const item of topSignals) {
  lines.push(`- **${item.signal}** — ${item.score}`);
}

fs.writeFileSync("interest-lanes/visual-culture/reports/status.json", JSON.stringify(status, null, 2) + "\n");
fs.writeFileSync("interest-lanes/visual-culture/reports/status.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "interest-lanes/visual-culture/reports/status.md",
  json: "interest-lanes/visual-culture/reports/status.json",
  references: status.counts.references,
  candidates: status.counts.candidates
}, null, 2));
