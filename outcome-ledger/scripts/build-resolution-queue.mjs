import fs from "node:fs";

const dataPath = "outcome-ledger/data/predictions.json";
const jsonPath = "outcome-ledger/reports/resolution-queue.json";
const mdPath = "outcome-ledger/reports/resolution-queue.md";

function readJson(path) {
  return JSON.parse(fs.readFileSync(path, "utf8"));
}

function daysOld(date) {
  if (!date) return 0;
  const t = Date.parse(date);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

const predictions = readJson(dataPath);
const unresolved = predictions.filter((p) => !p.resolvedAt && !p.outcomeAt && p.status !== "resolved");

const queue = unresolved
  .map((p) => {
    const ageDays = daysOld(p.createdAt || p.date || p.predictedAt);
    const confidence = Number(p.predictedConfidence ?? p.calibratedConfidence ?? p.probability ?? 0);
    const score = ageDays * 2 + confidence * 100;

    return {
      id: p.id,
      title: p.title,
      domain: p.domain ?? "unknown",
      confidence,
      ageDays,
      score,
      reason: `age ${ageDays}d, confidence ${confidence}`
    };
  })
  .sort((a, b) => b.score - a.score || b.confidence - a.confidence || b.ageDays - a.ageDays);

const report = {
  ok: true,
  unresolved: unresolved.length,
  candidates: queue,
  next: queue[0] ?? null
};

const lines = [
  "# Outcome Resolution Queue",
  "",
  `- Unresolved predictions: **${report.unresolved}**`,
  `- Next resolution: **${report.next ? report.next.title : "None"}**`,
  "",
  "## Queue",
  ""
];

if (queue.length === 0) {
  lines.push("- None.");
} else {
  for (const item of queue) {
    lines.push(`- **${item.title}** — ${item.domain}, confidence ${item.confidence}, age ${item.ageDays}d, score ${item.score.toFixed(2)}`);
  }
}

fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(mdPath, lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  unresolved: report.unresolved,
  next: report.next?.id ?? null,
  report: mdPath,
  json: jsonPath
}, null, 2));
