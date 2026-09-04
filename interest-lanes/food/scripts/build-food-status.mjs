import fs from "node:fs";
import path from "node:path";

// The Food / Restaurants lane is federated: its engine is the TasteGraph repo,
// not this one. This builder imports TasteGraph's state into a local lane report
// so the interest-lane pipeline can treat it like any other lane.
//
// Output is intentionally deterministic — no generatedAt — so the report only
// changes when TasteGraph's data changes. That keeps it out of the generated
// report freshness/restore cycle.

const LANE_ID = "food-restaurants";
const OUT_DIR = "interest-lanes/food/reports";
const OUT_JSON = `${OUT_DIR}/status.json`;
const OUT_MD = `${OUT_DIR}/status.md`;

function resolveSource() {
  const configured = process.env.TASTEGRAPH_PATH;
  const candidates = configured
    ? [configured]
    : [path.resolve(process.cwd(), "../tastegraph")];

  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, "package.json"))) {
      return { root: candidate, available: true };
    }
  }
  return { root: candidates[0] ?? null, available: false };
}

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function listDirs(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

const source = resolveSource();

let status;

if (!source.available) {
  status = {
    ok: true,
    lane: LANE_ID,
    name: "Food / Restaurants",
    external: { name: "TasteGraph", type: "repo", available: false },
    counts: { cities: 0, markets: 0, verticals: 0, exercised: 0, events: 0, outcomes: 0, feedback: 0 },
    lastEventAt: null,
    coverageBasis: "vertical",
    markets: [],
    nextCandidate: {
      id: "connect-tastegraph",
      title: "Point TASTEGRAPH_PATH at the TasteGraph repo",
      reason: "TasteGraph was not found beside this repo, so the food lane cannot report coverage."
    },
    topSignals: []
  };
} else {
  const marketsRoot = path.join(source.root, "src/data/markets");
  const cities = listDirs(marketsRoot);

  const markets = [];
  for (const city of cities) {
    for (const vertical of listDirs(path.join(marketsRoot, city))) {
      markets.push({ city, vertical, id: `${city}/${vertical}` });
    }
  }

  const events = readJson(path.join(source.root, "data/events.json"), []);
  const feedback = readJson(path.join(source.root, "data/feedback.json"), []);
  const scoreHistory = readJson(path.join(source.root, "data/score-history.json"), {});

  // TasteGraph score-history keys are shaped vertical:user:...:neighborhood:restaurant.
  // They carry no city segment, so coverage can only be measured per vertical,
  // never per city+vertical market. The report labels it that way on purpose.
  const exercised = new Set(
    Object.keys(scoreHistory)
      .map((key) => key.split(":")[0])
      .filter(Boolean)
  );

  const eventTally = new Map();
  let outcomes = 0;
  let lastEventAt = null;

  for (const event of Array.isArray(events) ? events : []) {
    const label = event.event ?? "unknown";
    eventTally.set(label, (eventTally.get(label) ?? 0) + 1);
    if (event.outcome) outcomes += 1;
    if (event.ts && (!lastEventAt || event.ts > lastEventAt)) lastEventAt = event.ts;
  }

  const topSignals = [...eventTally.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([signal, score]) => ({ signal, score }));

  const unexercised = markets.filter((market) => !exercised.has(market.vertical));
  const target = unexercised[0] ?? null;

  status = {
    ok: true,
    lane: LANE_ID,
    name: "Food / Restaurants",
    external: { name: "TasteGraph", type: "repo", available: true },
    counts: {
      cities: cities.length,
      markets: markets.length,
      verticals: new Set(markets.map((market) => market.vertical)).size,
      exercised: exercised.size,
      events: Array.isArray(events) ? events.length : 0,
      outcomes,
      feedback: Array.isArray(feedback) ? feedback.length : 0
    },
    lastEventAt,
    coverageBasis: "vertical",
    markets: markets.map((market) => ({
      ...market,
      verticalExercised: exercised.has(market.vertical)
    })),
    nextCandidate: target
      ? {
          id: `exercise-${target.city}-${target.vertical}`,
          title: `Run a ${target.vertical} session in ${target.city}`,
          reason: `The ${target.vertical} vertical is modelled in TasteGraph (${target.id}) but has no recorded scoring history yet.`
        }
      : {
          id: "resolve-outcomes",
          title: "Resolve outstanding TasteGraph recommendations",
          reason: "Every modelled market has scoring history; the gap is now outcome resolution, not coverage."
        },
    topSignals
  };
}

const counts = status.counts;
const lines = [
  "# Food / Restaurants Lane Status",
  "",
  `- Engine: **TasteGraph** (${status.external.available ? "connected" : "not found"})`,
  `- Cities: **${counts.cities}**`,
  `- Markets: **${counts.markets}**`,
  `- Verticals with history: **${counts.exercised} / ${counts.verticals}**`,
  `- Events: **${counts.events}** (resolved outcomes: **${counts.outcomes}**)`,
  `- Feedback records: **${counts.feedback}**`,
  `- Last event: ${status.lastEventAt ?? "none"}`,
  "",
  "## Next candidate",
  "",
  `**${status.nextCandidate.title}**`,
  "",
  status.nextCandidate.reason,
  ""
];

if (status.markets.length > 0) {
  lines.push("## Market coverage", "");
  lines.push(
    "TasteGraph scoring history is keyed by vertical, not by city, so coverage below",
    "reflects whether the **vertical** has history anywhere — not that city specifically.",
    ""
  );
  for (const market of status.markets) {
    lines.push(`- ${market.id} — ${market.verticalExercised ? "vertical exercised" : "vertical unexercised"}`);
  }
  lines.push("");
}

if (status.topSignals.length > 0) {
  lines.push("## Event signals", "");
  for (const item of status.topSignals) {
    lines.push(`- **${item.signal}** — ${item.score}`);
  }
  lines.push("");
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(status, null, 2) + "\n");
fs.writeFileSync(OUT_MD, lines.join("\n"));

console.log(JSON.stringify({
  ok: true,
  report: OUT_MD,
  json: OUT_JSON,
  external: status.external.name,
  available: status.external.available,
  markets: counts.markets,
  exercised: `${counts.exercised}/${counts.verticals}`
}, null, 2));
