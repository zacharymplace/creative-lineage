import fs from "node:fs";
import { execFileSync } from "node:child_process";

function readJson(path, fallback) {
  return fs.existsSync(path)
    ? JSON.parse(fs.readFileSync(path, "utf8"))
    : fallback;
}

execFileSync("npm", ["run", "check"], { stdio: "pipe" });
execFileSync("npm", ["run", "music:check"], { stdio: "pipe" });

const filmProfile = readJson("reports/lineage-profile.json", { signals: [] });
const filmQuestionnaires = readJson("reports/questionnaires/post-watch-report.json", {
  responses: [],
  aggregate: {}
});
const musicProfile = readJson("music-lineage/reports/profile.json", []);
const musicQuestionnaires = readJson("music-lineage/reports/questionnaires/post-listen-report.json", {
  responses: [],
  aggregate: {}
});

function normalizeFilmSignals(profile) {
  if (Array.isArray(profile)) return profile;

  if (Array.isArray(profile.signals)) {
    return profile.signals;
  }

  return Object.entries(profile)
    .filter(([, value]) => typeof value === "number")
    .map(([key, score]) => ({ category: "unknown", value: key, score }));
}

function top(items, count = 10) {
  return [...items]
    .filter((item) => item.value && Number.isFinite(Number(item.score)))
    .sort((a, b) => Number(b.score) - Number(a.score) || String(a.value).localeCompare(String(b.value)))
    .slice(0, count);
}

const filmSignals = top(normalizeFilmSignals(filmProfile), 12);
const musicSignals = top(musicProfile, 12);

const filmAggregate = filmQuestionnaires.aggregate ?? {};
const musicAggregate = musicQuestionnaires.aggregate ?? {};

const creativeTraits = [
  {
    trait: "emotional intimacy",
    score:
      Number(filmAggregate.actingCasting ?? 0) +
      Number(filmAggregate.writing ?? 0) +
      Number(musicAggregate.emotionalImpact ?? 0) +
      Number(musicAggregate.songwriting ?? 0)
  },
  {
    trait: "auteur-led craft",
    score:
      Number(filmAggregate.direction ?? 0) +
      Number(filmAggregate.writing ?? 0) +
      Number(musicAggregate.songwriting ?? 0) +
      Number(musicAggregate.production ?? 0)
  },
  {
    trait: "atmosphere and texture",
    score:
      Number(filmAggregate.cinematography ?? 0) +
      Number(filmAggregate.scoreSound ?? 0) +
      Number(musicAggregate.production ?? 0) +
      Number(musicAggregate.mixing ?? 0)
  },
  {
    trait: "replayable emotional worlds",
    score:
      Number(musicAggregate.replayValue ?? 0) +
      Number(musicAggregate.emotionalImpact ?? 0) +
      Number(filmAggregate.productionDesign ?? 0) +
      Number(filmAggregate.cinematography ?? 0)
  }
]
  .map((item) => ({ ...item, score: Math.round(item.score * 10) / 10 }))
  .sort((a, b) => b.score - a.score);

const highAffinityContributors = [
  ...filmSignals
    .filter((signal) => ["directors", "writers", "producers", "cinematographers", "editors", "composers"].includes(signal.category))
    .map((signal) => ({ source: "film", ...signal })),
  ...musicSignals
    .filter((signal) => ["producers", "songwriters", "engineers", "mixers", "masteringEngineers"].includes(signal.category))
    .map((signal) => ({ source: "music", ...signal }))
].slice(0, 12);

const highAffinityInstitutions = [
  ...filmSignals
    .filter((signal) => signal.category === "productionCompanies")
    .map((signal) => ({ source: "film", ...signal })),
  ...musicSignals
    .filter((signal) => signal.category === "labels")
    .map((signal) => ({ source: "music", ...signal }))
].slice(0, 12);

const highAffinityModes = [
  ...filmSignals
    .filter((signal) => signal.category === "tags")
    .map((signal) => ({ source: "film", ...signal })),
  ...musicSignals
    .filter((signal) => ["genres", "moods"].includes(signal.category))
    .map((signal) => ({ source: "music", ...signal }))
].slice(0, 16);

const identity = {
  ok: true,
  generatedAt: new Date().toISOString(),
  inputs: {
    filmSignals: filmSignals.length,
    filmQuestionnaireResponses: filmQuestionnaires.responses?.length ?? 0,
    musicSignals: musicSignals.length,
    musicQuestionnaireResponses: musicQuestionnaires.responses?.length ?? 0
  },
  creativeTraits,
  highAffinityContributors,
  highAffinityInstitutions,
  highAffinityModes,
  crossMediaRead: {
    summary:
      "The current profile points toward intimate, emotionally controlled, craft-led work with strong atmosphere and repeatable emotional texture.",
    recommendedExploration:
      "Prioritize albums and films with strong writer/director or songwriter/producer authorship, sparse emotional worlds, and recognizable label/studio taste."
  }
};

const lines = [
  "# Creative Identity",
  "",
  `Generated: ${identity.generatedAt}`,
  "",
  "## Core creative traits",
  ""
];

for (const trait of identity.creativeTraits) {
  lines.push(`- **${trait.trait}** — score ${trait.score.toFixed(1)}`);
}

lines.push("");
lines.push("## High-affinity contributors");
lines.push("");

for (const signal of identity.highAffinityContributors) {
  lines.push(`- **${signal.value}** (${signal.source}, ${signal.category}) — score ${Number(signal.score).toFixed(1)}`);
}

lines.push("");
lines.push("## High-affinity studios, labels, and institutions");
lines.push("");

for (const signal of identity.highAffinityInstitutions) {
  lines.push(`- **${signal.value}** (${signal.source}, ${signal.category}) — score ${Number(signal.score).toFixed(1)}`);
}

lines.push("");
lines.push("## High-affinity modes");
lines.push("");

for (const signal of identity.highAffinityModes) {
  lines.push(`- **${signal.value}** (${signal.source}, ${signal.category}) — score ${Number(signal.score).toFixed(1)}`);
}

lines.push("");
lines.push("## Cross-media read");
lines.push("");
lines.push(identity.crossMediaRead.summary);
lines.push("");
lines.push("## Recommended exploration");
lines.push("");
lines.push(identity.crossMediaRead.recommendedExploration);

fs.writeFileSync("creative-identity/reports/creative-identity.json", JSON.stringify(identity, null, 2) + "\n");
fs.writeFileSync("creative-identity/reports/creative-identity.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "creative-identity/reports/creative-identity.md",
  json: "creative-identity/reports/creative-identity.json"
}, null, 2));
