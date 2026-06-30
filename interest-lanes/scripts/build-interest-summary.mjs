import fs from "node:fs";
function laneReportPath(lane) {
  if (lane.report) return lane.report;

  const fallbackReports = {
    film: "reports/operator-brief.json",
    music: "music-lineage/reports/status.json",
    books: "book-lineage/reports/profile.json",
    games: "interest-lanes/games/reports/status.json",
    "visual-culture": "interest-lanes/visual-culture/reports/status.json",
    "food-restaurants": "external:TasteGraph",
    "physical-builds": "interest-lanes/physical-builds/reports/status.json",
    places: "interest-lanes/places/reports/status.json"
  };

  return fallbackReports[lane.id] ?? null;
}


function readJson(path, fallback = null) {
  if (!fs.existsSync(path)) return fallback;
  return JSON.parse(fs.readFileSync(path, "utf8"));
}

const interestStatus = readJson("interest-lanes/reports/status.json", null);

if (!interestStatus?.lanes) {
  throw new Error("Missing interest-lanes/reports/status.json. Run npm run interest:status first.");
}

const lanes = interestStatus.lanes.map((lane) => {
  const reportStatus = lane.report ? readJson(lane.report, null) : null;

  return {
    id: lane.id,
    name: lane.name,
    status: lane.status,
    nextAction: lane.nextAction,
    report: laneReportPath(lane),
    nextCandidate: reportStatus?.nextCandidate ?? reportStatus?.nextMission ?? null,
    counts: reportStatus?.counts ?? null
  };
});

const activeLanes = lanes.filter((lane) =>
  ["active", "external-active"].includes(lane.status)
);

const summary = {
  ok: true,
  generatedAt: new Date().toISOString(),
  counts: {
    total: lanes.length,
    active: activeLanes.length,
    seed: lanes.filter((lane) => lane.status === "seed").length,
    hold: lanes.filter((lane) => lane.status === "hold").length
  },
  activeLanes,
  nextActions: activeLanes.map((lane) => ({
    id: lane.id,
    name: lane.name,
    nextAction: lane.nextAction,
    nextCandidate: lane.nextCandidate
  }))
};

const lines = [
  "# Interest Lanes Summary",
  "",
  `Generated: ${summary.generatedAt}`,
  "",
  "## Counts",
  "",
  `- Total: **${summary.counts.total}**`,
  `- Active: **${summary.counts.active}**`,
  `- Seed: **${summary.counts.seed}**`,
  `- Hold: **${summary.counts.hold}**`,
  "",
  "## Active lane next actions",
  ""
];

for (const lane of summary.nextActions) {
  lines.push(`### ${lane.name}`);
  lines.push("");
  lines.push(`- Next action: ${lane.nextAction}`);
  if (lane.nextCandidate?.title) {
    lines.push(`- Next candidate: **${lane.nextCandidate.title}**`);
  }
  lines.push("");
}

fs.writeFileSync("interest-lanes/reports/summary.json", JSON.stringify(summary, null, 2) + "\n");
fs.writeFileSync("interest-lanes/reports/summary.md", lines.join("\n").trimEnd() + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "interest-lanes/reports/summary.md",
  json: "interest-lanes/reports/summary.json",
  active: summary.counts.active
}, null, 2));
