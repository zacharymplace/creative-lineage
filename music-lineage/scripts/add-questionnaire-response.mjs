import fs from "node:fs";

const [
  releaseId,
  overallRatingRaw,
  songwritingRaw,
  vocalPerformanceRaw,
  productionRaw,
  arrangementRaw,
  mixingRaw,
  masteringRaw,
  emotionalImpactRaw,
  replayValueRaw,
  labelFitRaw,
  ...noteParts
] = process.argv.slice(2);

if (!releaseId) {
  throw new Error(
    "Usage: node music-lineage/scripts/add-questionnaire-response.mjs <release-id> <overall> <songwriting> <vocalPerformance> <production> <arrangement> <mixing> <mastering> <emotionalImpact> <replayValue> <labelFit> <notes>"
  );
}

const releases = JSON.parse(fs.readFileSync("music-lineage/data/releases.json", "utf8"));
const release = releases.find((entry) => entry.id === releaseId);

if (!release) {
  throw new Error(`Unknown release: ${releaseId}`);
}

function score(value, label) {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0 || number > 5) {
    throw new Error(`Invalid ${label}: expected 0-5.`);
  }

  return number;
}

const response = {
  releaseId,
  listenedAt: new Date().toISOString().slice(0, 10),
  overallRating: score(overallRatingRaw, "overallRating"),
  signals: {
    songwriting: score(songwritingRaw, "songwriting"),
    vocalPerformance: score(vocalPerformanceRaw, "vocalPerformance"),
    production: score(productionRaw, "production"),
    arrangement: score(arrangementRaw, "arrangement"),
    mixing: score(mixingRaw, "mixing"),
    mastering: score(masteringRaw, "mastering"),
    emotionalImpact: score(emotionalImpactRaw, "emotionalImpact"),
    replayValue: score(replayValueRaw, "replayValue"),
    labelFit: score(labelFitRaw, "labelFit")
  },
  notes: noteParts.join(" ").trim()
};

if (!response.notes) {
  throw new Error("Notes are required.");
}

fs.mkdirSync("music-lineage/data/questionnaires", { recursive: true });
fs.writeFileSync(
  `music-lineage/data/questionnaires/${releaseId}.json`,
  JSON.stringify(response, null, 2) + "\n"
);

console.log(JSON.stringify({
  ok: true,
  releaseId,
  title: release.title,
  path: `music-lineage/data/questionnaires/${releaseId}.json`
}, null, 2));
