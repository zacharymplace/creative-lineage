import fs from "node:fs";
import { execFileSync } from "node:child_process";

const resolutionQueuePath = "outcome-ledger/reports/resolution-queue.json";


function readJsonIfExists(path) {
  if (!fs.existsSync(path)) return null;
  return JSON.parse(fs.readFileSync(path, "utf8"));
}
function readJson(path, fallback) {
  return fs.existsSync(path)
    ? JSON.parse(fs.readFileSync(path, "utf8"))
    : fallback;
}


const films = readJson("data/films.json", []);
const ratings = readJson("data/ratings.json", []);
const recommendations = readJson("reports/recommendations.json", []);
const priorities = readJson("reports/watchlist-priority.json", []);
const imports = readJson("reports/import-status.json", []);
const questionnaire = readJson("reports/questionnaires/post-watch-report.json", {
  responses: [],
  aggregate: {}
});

const nextWatch = priorities[0] ?? null;
const interestStatus = readJson("interest-lanes/reports/status.json", null);
const interestSummary = readJson("interest-lanes/reports/summary.json", null);
const interestNext = readJson("interest-lanes/reports/next.json", null);
const resolutionQueue = readJsonIfExists(resolutionQueuePath);
const nextResolution = resolutionQueue?.next ?? null;

function pressureValue(item) {
  return item?.pressure ?? item?.rotationPressure ?? item?.score ?? item?.pressureScore ?? item?.priority ?? null;
}

function formatPressure(value) {
  return Number.isFinite(value) ? value.toFixed(2) : "n/a";
}

function buildGovernedAction({ interestNext, rotationPressure }) {
  const threshold = 1;
  const current = interestNext?.next ?? null;
  const rotation = rotationPressure?.recommendedRotation ?? null;
  const currentFromQueue = Array.isArray(rotationPressure?.lanes)
    ? rotationPressure.lanes.find((lane) => lane.id === current?.id || lane.name === current?.name)
    : null;

  const currentNextPressure = pressureValue(currentFromQueue) ?? pressureValue(rotationPressure?.currentNext) ?? pressureValue(current);
  const recommendedPressure = pressureValue(rotation);
  const delta =
    Number.isFinite(recommendedPressure) && Number.isFinite(currentNextPressure)
      ? recommendedPressure - currentNextPressure
      : null;

  const shouldRotate = rotation && Number.isFinite(delta) && delta >= threshold;

  return {
    mode: shouldRotate ? "human-approved-rotation" : "human-approved-action",
    currentNext: current?.name ?? "Film",
    currentNextPressure,
    recommendedLane: rotation?.name ?? rotation?.id ?? null,
    recommendedPressure,
    delta,
    threshold,
    lane: shouldRotate ? (rotation.name ?? rotation.id) : (current?.name ?? "Film"),
    action: shouldRotate
      ? (rotation.nextAction ?? rotation.action)
      : (current?.nextAction ?? "Watch Prisoners (2013), then capture a post-watch questionnaire."),
    reason: shouldRotate
      ? `Rotation pressure exceeds current next by ${formatPressure(delta)}.`
      : "Current next action remains inside rotation tolerance."
  };
}

const rotationPressurePath = "interest-lanes/reports/rotation-pressure.json";
const rotationPressure = readJson(rotationPressurePath, null);
const sourcesStatus = readJson("interest-lanes/sources/reports/status.json", null);
const databaseGrowthStatus = readJson("database-growth/reports/status.json", null);
const databaseGrowthNext = readJson("database-growth/reports/next.json", null);

function buildSourceSweeps(sourcesStatus, now = Date.now()) {
  if (!sourcesStatus?.sources) return null;

  const overdue = [];
  for (const source of sourcesStatus.sources) {
    // Only active sources can promote. Nagging to sweep a seed or held source
    // asks for work that has nowhere to land.
    if (source.status !== "active") continue;
    const due = source.dueAt ? Date.parse(source.dueAt) : null;
    const neverSwept = !source.lastReviewedAt;
    if (!neverSwept && !(Number.isFinite(due) && due <= now)) continue;
    overdue.push({
      id: source.id,
      name: source.name,
      role: source.role,
      cadenceDays: source.cadenceDays,
      dueAt: source.dueAt,
      neverSwept,
      overdueDays: neverSwept || !Number.isFinite(due) ? null : Math.floor((now - due) / 86400000)
    });
  }

  overdue.sort((a, b) => {
    if (a.neverSwept !== b.neverSwept) return a.neverSwept ? -1 : 1;
    if (a.overdueDays !== b.overdueDays) return (b.overdueDays ?? 0) - (a.overdueDays ?? 0);
    return a.id.localeCompare(b.id);
  });

  return {
    counts: sourcesStatus.counts,
    overdue,
    nextSweep: overdue[0] ?? null,
    nextCandidate: sourcesStatus.nextCandidate ?? null
  };
}

const sourceSweeps = buildSourceSweeps(sourcesStatus);

const governedAction = buildGovernedAction({ interestNext, rotationPressure });

const governedActionStatus = JSON.parse(
  execFileSync("node", ["scripts/governed-action-ledger-status.mjs"], {
    encoding: "utf8"
  })
);

const brief = {
  ok: true,
  generatedAt: new Date().toISOString(),
  counts: {
    films: films.length,
    ratings: ratings.length,
    recommendations: recommendations.length,
    watchlistCandidates: priorities.length,
    questionnaireResponses: questionnaire.responses.length
  },
  nextWatch,
  nextResolution,
  topRecommendations: recommendations.slice(0, 3),
  imports,
  questionnaireAggregate: questionnaire.aggregate,
  interestStatus,
  interestSummary,
  interestNext,
  rotationPressure,
  sourceSweeps,
  databaseGrowthStatus,
  governedAction,
  governedActionStatus,
  nextAction: nextWatch
    ? `Watch ${nextWatch.title} (${nextWatch.year}), then run questionnaire:add to capture contributor-specific signals.`
    : "Add more candidate films or ratings to restore the recommendation queue."
};

const lines = [
  "# Creative Lineage Operator Brief",
  "",
  `Generated: ${brief.generatedAt}`,
  "",
  "## Status",
  "",
  `- Films: **${brief.counts.films}**`,
  `- Ratings: **${brief.counts.ratings}**`,
  `- Recommendations: **${brief.counts.recommendations}**`,
  `- Watchlist candidates: **${brief.counts.watchlistCandidates}**`,
  `- Questionnaire responses: **${brief.counts.questionnaireResponses}**`,
  "",
  "## Next watch",
  ""
];

if (nextWatch) {
  lines.push(`**${nextWatch.title} (${nextWatch.year})**`);
  lines.push("");
  lines.push(`- Priority score: **${nextWatch.priorityScore}**`);
  lines.push(`- Confidence: **${nextWatch.confidence}**`);
} else {
  lines.push("No next watch available.");
}

lines.push("");
lines.push("## Top recommendations");
lines.push("");

for (const item of brief.topRecommendations) {
  lines.push(`- **${item.title} (${item.year})** — confidence ${item.confidence}; score ${item.totalScore}`);
}

lines.push("");
lines.push("## Import readiness");
lines.push("");

for (const adapter of imports) {
  lines.push(`- **${adapter.adapter}** — preview: ${adapter.preview ? "yes" : "no"}, apply: ${adapter.apply ? "yes" : "no"}, guarded: ${adapter.guarded ? "yes" : "no"}`);
}

lines.push("");
lines.push("## Questionnaire signal summary");
lines.push("");

for (const [key, value] of Object.entries(brief.questionnaireAggregate)) {
  lines.push(`- ${key}: **${value}**`);
}

lines.push("");
lines.push("");
lines.push("## Interest lanes");
lines.push("");

if (interestStatus?.counts) {
  lines.push(`- Total lanes: **${interestStatus.counts.total}**`);
  lines.push(`- Active: **${interestStatus.counts.active}**`);
  if (interestStatus.counts.externalActive !== undefined) {
    lines.push(`- External active: **${interestStatus.counts.externalActive}**`);
  }
  lines.push(`- Seed: **${interestStatus.counts.seed}**`);
  lines.push(`- Hold: **${interestStatus.counts.hold}**`);
  if (interestStatus.nextLane) {
    lines.push(`- Next lane: **${interestStatus.nextLane.name}**`);
    lines.push(`- Lane action: ${interestStatus.nextLane.nextAction}`);
  }
  lines.push("- Source: `interest-lanes/reports/status.json`");
  if (interestSummary?.activeLanes) {
    lines.push(`- Summary source: \`interest-lanes/reports/summary.json\``);
    lines.push(`- Summary active lanes: **${interestSummary.activeLanes.length}**`);
  }
} else {
  lines.push("- Interest lane status has not been generated yet.");
}


lines.push("");
lines.push("## Interest next");
lines.push("");

if (interestNext?.next) {
  lines.push(`- Lane: **${interestNext.next.name}**`);
  lines.push(`- Action: ${interestNext.next.nextAction}`);
  if (interestNext.next.nextCandidate) {
    lines.push(`- Candidate: **${interestNext.next.nextCandidate}**`);
  }
  if (interestNext.next.report) {
    lines.push(`- Source: \`${interestNext.next.report}\``);
  }
} else {
  lines.push("- No interest lane action available.");
}

lines.push("");
lines.push("## Interest rotation pressure");
lines.push("");

if (rotationPressure?.recommendedRotation) {
  const rotation = rotationPressure.recommendedRotation;
  lines.push(`- Recommended: **${rotation.name ?? rotation}**`);
  const pressure = rotation.pressure ?? rotation.rotationPressure ?? rotation.score ?? rotation.pressureScore ?? rotation.priority ?? "n/a";
  lines.push(`- Pressure: **${typeof pressure === "number" ? pressure.toFixed(2) : pressure}**`);
  lines.push(`- Action: ${rotation.nextAction ?? rotation.action ?? "n/a"}`);
} else {
  lines.push("- No rotation pressure report found.");
}

lines.push("");
lines.push("## Sources");
lines.push("");

if (sourceSweeps) {
  const { counts, overdue, nextSweep } = sourceSweeps;
  lines.push(`- Sources: **${counts.sources}**`);
  lines.push(`- Lanes with no upstream supply: **${counts.lanesUnsupplied}**`);
  lines.push(`- Sweeps due: **${overdue.length}**`);

  for (const source of overdue) {
    const lateness = source.neverSwept ? "never swept" : `${source.overdueDays}d overdue`;
    lines.push(`- **${source.name}** (${source.role}) — ${lateness}, every ${source.cadenceDays}d`);
  }

  if (nextSweep) {
    lines.push(`- Next sweep: **${nextSweep.name}**`);
    lines.push(`- Command: \`npm run sources:review -- ${nextSweep.id}\``);
  }
  lines.push("- Source: `interest-lanes/sources/reports/status.json`");
} else {
  lines.push("- No sources status report found.");
}

lines.push("");
lines.push("## Database growth");
lines.push("");

if (databaseGrowthStatus?.ok) {
  lines.push(`- Entries: **${databaseGrowthStatus.entries}**`);
  lines.push(`- Active: **${databaseGrowthStatus.active}**`);

  for (const entry of databaseGrowthStatus.items ?? []) {
    const displayName = entry.name ?? entry.domain ?? entry.id;
    lines.push(`- **${displayName}** — ${entry.status}; next: ${entry.nextAction}`);
  }

  if (databaseGrowthNext?.next) {
    lines.push(`- Selected next: **${databaseGrowthNext.next.id}**`);
    lines.push(`- Next action: ${databaseGrowthNext.next.nextAction}`);
    lines.push("- Next source: `database-growth/reports/next.json`");
  }
  lines.push("- Source: `database-growth/reports/status.json`");
} else {
  lines.push("- No database growth status report found.");
}

lines.push("");
lines.push("## Outcome resolution queue");
lines.push("");

if (nextResolution) {
  lines.push(`- Next resolution: **${nextResolution.title}**`);
  lines.push(`- Domain: **${nextResolution.domain}**`);
  lines.push(`- Confidence: **${nextResolution.confidence}**`);
  lines.push(`- Age: **${nextResolution.ageDays}d**`);
  lines.push(`- Queue score: **${Number(nextResolution.score).toFixed(2)}**`);
  lines.push(`- Source: \`${resolutionQueuePath}\``);
} else {
  lines.push("- No unresolved outcome resolution candidate found.");
}

lines.push("");
lines.push("## Governed action status");
lines.push("");
lines.push(`- Status: **${brief.governedActionStatus.status}**`);
lines.push(`- Entries: **${brief.governedActionStatus.entries}**`);
lines.push(`- Age hours: **${brief.governedActionStatus.ageHours ?? "n/a"}**`);
lines.push(`- Stale after hours: **${brief.governedActionStatus.staleHours}**`);

lines.push("");
lines.push("## Recommended governed action");
lines.push("");
lines.push(`- Mode: **${brief.governedAction.mode}**`);
lines.push(`- Current next: **${brief.governedAction.currentNext}** (${formatPressure(brief.governedAction.currentNextPressure)})`);
lines.push(`- Rotation candidate: **${brief.governedAction.recommendedLane ?? "n/a"}** (${formatPressure(brief.governedAction.recommendedPressure)})`);
lines.push(`- Delta: **${formatPressure(brief.governedAction.delta)}**`);
lines.push(`- Threshold: **${formatPressure(brief.governedAction.threshold)}**`);
lines.push(`- Lane: **${brief.governedAction.lane}**`);
lines.push(`- Action: ${brief.governedAction.action}`);
lines.push(`- Reason: ${brief.governedAction.reason}`);
lines.push("");

lines.push("## Recommended next action");
lines.push("");
lines.push(brief.nextAction);


fs.writeFileSync("reports/operator-brief.json", JSON.stringify(brief, null, 2) + "\n");
fs.writeFileSync("reports/operator-brief.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "reports/operator-brief.md",
  json: "reports/operator-brief.json",
  nextAction: brief.nextAction
}, null, 2));
