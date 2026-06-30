import fs from "node:fs";

const directory = "music-lineage/data/questionnaires";
const releases = JSON.parse(fs.readFileSync("music-lineage/data/releases.json", "utf8"));
const releaseById = new Map(releases.map((release) => [release.id, release]));

const responses = fs.existsSync(directory)
  ? fs.readdirSync(directory)
      .filter((file) => file.endsWith(".json") && file !== "schema.json")
      .map((file) => JSON.parse(fs.readFileSync(`${directory}/${file}`, "utf8")))
  : [];

const totals = {};
const counts = {};

for (const response of responses) {
  if (!releaseById.has(response.releaseId)) {
    throw new Error(`Questionnaire references unknown release: ${response.releaseId}`);
  }

  for (const [key, value] of Object.entries(response.signals ?? {})) {
    totals[key] = (totals[key] ?? 0) + Number(value);
    counts[key] = (counts[key] ?? 0) + 1;
  }
}

const aggregate = Object.fromEntries(
  Object.entries(totals).map(([key, value]) => [
    key,
    Math.round((value / counts[key]) * 10) / 10
  ])
);

const lines = [
  "# Music Lineage Post-Listen Questionnaire Report",
  "",
  "## Aggregate listening signals",
  ""
];

if (Object.keys(aggregate).length === 0) {
  lines.push("No questionnaire responses yet.");
} else {
  for (const [key, value] of Object.entries(aggregate)) {
    lines.push(`- ${key}: **${value}**`);
  }
}

lines.push("");
lines.push("## Responses");
lines.push("");

for (const response of responses) {
  const release = releaseById.get(response.releaseId);

  lines.push(`### ${release.title} (${release.year})`);
  lines.push("");
  lines.push(`Artists: **${release.artists.join(", ")}**`);
  lines.push(`Overall rating: **${response.overallRating}/5**`);
  lines.push(`Listened at: **${response.listenedAt}**`);
  lines.push("");
  lines.push("Signals:");
  for (const [key, value] of Object.entries(response.signals)) {
    lines.push(`- ${key}: **${value}/5**`);
  }
  lines.push("");
  lines.push(`Notes: ${response.notes}`);
  lines.push("");
}

fs.writeFileSync(
  "music-lineage/reports/questionnaires/post-listen-report.json",
  JSON.stringify({ responses, aggregate }, null, 2) + "\n"
);
fs.writeFileSync(
  "music-lineage/reports/questionnaires/post-listen-report.md",
  lines.join("\n") + "\n"
);

console.log(JSON.stringify({
  ok: true,
  responses: responses.length,
  report: "music-lineage/reports/questionnaires/post-listen-report.md",
  json: "music-lineage/reports/questionnaires/post-listen-report.json"
}, null, 2));
