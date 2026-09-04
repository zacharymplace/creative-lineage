import fs from "node:fs";

// Sources are manual surfaces — nothing here can be counted by API. What the
// system can track is the promotion contract and the sweep cadence.
//
// Deterministic on purpose: dueAt is derived from lastReviewedAt + cadenceDays,
// never from the clock, so this report changes only when the registry changes.
// Whether a source is *overdue* is a question for whoever reads it, at read time.

const SOURCES_PATH = "interest-lanes/sources/data/registry.json";
const LANES_PATH = "interest-lanes/data/registry.json";
const OUT_DIR = "interest-lanes/sources/reports";
const OUT_JSON = `${OUT_DIR}/status.json`;
const OUT_MD = `${OUT_DIR}/status.md`;

const sources = JSON.parse(fs.readFileSync(SOURCES_PATH, "utf8"));
const lanes = JSON.parse(fs.readFileSync(LANES_PATH, "utf8"));

function dueAt(source) {
  if (!source.lastReviewedAt) return null;
  const base = Date.parse(source.lastReviewedAt);
  if (Number.isNaN(base)) return null;
  return new Date(base + source.cadenceDays * 86400000).toISOString();
}

const scored = sources
  .map((source) => ({
    id: source.id,
    name: source.name,
    role: source.role,
    status: source.status,
    system: source.system,
    cadenceDays: source.cadenceDays,
    lastReviewedAt: source.lastReviewedAt,
    dueAt: dueAt(source),
    promotesTo: source.promotesTo,
    criteria: source.promotionCriteria.length,
    domains: source.domains.length,
    unmapped: source.domains.filter((domain) => domain.feeds.length === 0).map((domain) => domain.name)
  }))
  // Never-reviewed sorts first: an unswept source is the most overdue thing there is.
  .sort((a, b) => {
    if (a.dueAt === null && b.dueAt !== null) return -1;
    if (b.dueAt === null && a.dueAt !== null) return 1;
    if (a.dueAt === null && b.dueAt === null) return a.id.localeCompare(b.id);
    return a.dueAt.localeCompare(b.dueAt);
  });

// Which lanes actually receive from a source, and which have no upstream at all.
const fed = new Map();
for (const source of sources) {
  for (const domain of source.domains) {
    for (const laneId of domain.feeds) {
      if (!fed.has(laneId)) fed.set(laneId, []);
      fed.get(laneId).push(`${source.id}/${domain.id}`);
    }
  }
}

// A lane is supplied either by a source (material flows in) or by an
// externalSystem (an engine owns the material outright). Only a lane with
// neither is genuinely starved, so the three cases are kept apart.
const laneCoverage = lanes
  .map((lane) => {
    const laneSources = (fed.get(lane.id) ?? []).sort();
    const engine = lane.externalSystem?.name ?? null;
    return {
      id: lane.id,
      name: lane.name,
      sources: laneSources,
      engine,
      supply: laneSources.length > 0 ? "source" : engine ? "engine" : "none"
    };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

const unmappedDomains = sources.flatMap((source) =>
  source.domains
    .filter((domain) => domain.feeds.length === 0)
    .map((domain) => ({ source: source.id, domain: domain.id, name: domain.name }))
);

const orphanLanes = laneCoverage.filter((lane) => lane.supply === "none");
const engineLanes = laneCoverage.filter((lane) => lane.supply === "engine");
const target = scored[0] ?? null;

const status = {
  ok: true,
  counts: {
    sources: sources.length,
    byRole: sources.reduce((acc, source) => {
      acc[source.role] = (acc[source.role] ?? 0) + 1;
      return acc;
    }, {}),
    domains: sources.reduce((total, source) => total + source.domains.length, 0),
    unmappedDomains: unmappedDomains.length,
    lanes: laneCoverage.length,
    lanesWithSource: laneCoverage.filter((lane) => lane.supply === "source").length,
    lanesWithEngine: engineLanes.length,
    lanesUnsupplied: orphanLanes.length
  },
  nextCandidate: target
    ? {
        id: `review-${target.id}`,
        title: `Sweep ${target.name}`,
        reason: target.lastReviewedAt
          ? `Cadence is ${target.cadenceDays} days; the sweep came due ${target.dueAt}.`
          : `${target.name} has never been swept through this system, so nothing has been promoted out of it yet.`
      }
    : null,
  sources: scored,
  laneCoverage,
  unmappedDomains,
  topSignals: laneCoverage
    .map((lane) => ({ signal: lane.id, score: lane.sources.length }))
    .sort((a, b) => b.score - a.score || a.signal.localeCompare(b.signal))
};

const counts = status.counts;
const lines = [
  "# Interest Sources Status",
  "",
  "A source feeds lanes and owns no outcomes. It holds material until promotion criteria are met.",
  "",
  `- Sources: **${counts.sources}** (${Object.entries(counts.byRole)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([role, n]) => `${role}: ${n}`)
    .join(", ")})`,
  `- Domains: **${counts.domains}** — **${counts.unmappedDomains}** feed no lane`,
  `- Lanes fed by a source: **${counts.lanesWithSource}** of ${counts.lanes}`,
  `- Lanes backed by an engine instead: **${counts.lanesWithEngine}**`,
  `- Lanes with no upstream supply at all: **${counts.lanesUnsupplied}**`,
  ""
];

if (status.nextCandidate) {
  lines.push("## Next candidate", "", `**${status.nextCandidate.title}**`, "", status.nextCandidate.reason, "");
}

lines.push("## Sweep queue", "");
for (const source of status.sources) {
  const due = source.dueAt ? `due ${source.dueAt.slice(0, 10)}` : "never swept";
  lines.push(`- **${source.name}** (${source.role}) — every ${source.cadenceDays}d, ${due}`);
}
lines.push("");

lines.push("## Promotion path", "");
for (const source of status.sources) {
  const target = source.promotesTo ?? "terminal";
  lines.push(`- ${source.id} → ${target} — ${source.criteria} criteria`);
}
lines.push("");

if (unmappedDomains.length > 0) {
  lines.push("## Domains with nowhere to land", "");
  for (const domain of unmappedDomains) {
    lines.push(`- ${domain.source}: **${domain.name}** feeds no lane`);
  }
  lines.push("");
}

if (engineLanes.length > 0) {
  lines.push("## Lanes backed by an engine", "");
  lines.push("These need no source: an external system owns their material outright.", "");
  for (const lane of engineLanes) {
    lines.push(`- ${lane.name} — ${lane.engine}`);
  }
  lines.push("");
}

if (orphanLanes.length > 0) {
  lines.push("## Lanes with no upstream supply", "");
  lines.push("No source feeds these and no engine owns them, so every candidate has to be invented by hand.", "");
  for (const lane of orphanLanes) {
    lines.push(`- ${lane.name}`);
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
  sources: counts.sources,
  unmappedDomains: counts.unmappedDomains,
  lanesUnsupplied: counts.lanesUnsupplied
}, null, 2));
