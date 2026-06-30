import fs from "node:fs";

function readJson(path, fallback) {
  return fs.existsSync(path)
    ? JSON.parse(fs.readFileSync(path, "utf8"))
    : fallback;
}

const summaryPath = "interest-lanes/reports/summary.json";
const summary = readJson(summaryPath, null);

if (!summary?.activeLanes?.length) {
  throw new Error("Missing interest summary active lanes. Run npm run interest:summary first.");
}

const lanePriority = [
  "Film",
  "Physical Builds / Robots",
  "Food / Restaurants",
  "Places / Weekend Trips",
  "Games",
  "Graphic Tees / Visual Culture",
  "Music",
  "Books"
];

const candidates = summary.activeLanes.map((lane) => {
  const priorityIndex = lanePriority.indexOf(lane.name);
  const priority = priorityIndex === -1 ? 999 : priorityIndex;

  return {
    id: lane.id,
    name: lane.name,
    status: lane.status,
    priority,
    nextAction: lane.nextAction,
    nextCandidate: lane.nextCandidate ?? null,
    source: lane.report ?? null
  };
});

candidates.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));

const next = candidates[0];

const report = {
  ok: true,
  generatedAt: new Date().toISOString(),
  source: summaryPath,
  next,
  candidates
};

const lines = [
  "# Interest Lanes Next Action",
  "",
  `Generated: ${report.generatedAt}`,
  "",
  "## Next action",
  "",
  `**${next.name}**`,
  "",
  `- Action: ${next.nextAction}`,
  `- Status: **${next.status}**`,
  `- Source: \`${next.source}\``
];

if (next.nextCandidate) {
  lines.push(`- Next candidate: **${next.nextCandidate.title}**`);
}

lines.push("", "## Queue", "");

for (const item of candidates) {
  const candidateText = item.nextCandidate ? ` — ${item.nextCandidate.title}` : "";
  lines.push(`- **${item.name}**${candidateText}: ${item.nextAction}`);
}

fs.writeFileSync("interest-lanes/reports/next.json", JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync("interest-lanes/reports/next.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "interest-lanes/reports/next.md",
  json: "interest-lanes/reports/next.json",
  next: next.name
}, null, 2));
