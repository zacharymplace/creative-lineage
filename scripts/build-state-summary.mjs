import fs from "node:fs";

function readJson(path, fallback) {
  return fs.existsSync(path)
    ? JSON.parse(fs.readFileSync(path, "utf8"))
    : fallback;
}

const films = readJson("data/films.json", []);
const ratings = readJson("data/ratings.json", []);
const watchlist = readJson("data/watchlist.json", []);
const activityLog = readJson("data/activity-log.json", []);
const profile = readJson("reports/lineage-profile.json", []);
const recommendations = readJson("reports/recommendations.json", []);
const contributors = readJson("reports/contributor-index.json", []);
const lineageGraph = readJson("reports/lineage-graph.json", { meta: { nodeCount: 0, edgeCount: 0 } });
const candidateSuggestions = fs.existsSync("reports/candidate-suggestions.md")
  ? fs.readFileSync("reports/candidate-suggestions.md", "utf8")
  : "";

const statusCounts = watchlist.reduce((counts, item) => {
  counts[item.status] = (counts[item.status] ?? 0) + 1;
  return counts;
}, {});

const topSignals = profile.slice(0, 8);
const topRecommendations = recommendations.slice(0, 5);
const recentActivity = [...activityLog]
  .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
  .slice(0, 5);

const candidateSuggestionCount = (candidateSuggestions.match(/^## /gm) ?? []).length;

const summary = {
  films: films.length,
  ratings: ratings.length,
  watchlistItems: watchlist.length,
  watchlistStatusCounts: statusCounts,
  profileSignals: profile.length,
  recommendations: recommendations.length,
  candidateSuggestions: candidateSuggestionCount,
  activityEvents: activityLog.length,
  contributors: contributors.length,
  graphNodes: lineageGraph.meta.nodeCount,
  graphEdges: lineageGraph.meta.edgeCount,
  topSignals: topSignals.map((signal) => ({
    name: signal.name,
    label: signal.label,
    score: Number(signal.score.toFixed(1)),
    appearances: signal.appearances
  })),
  topRecommendations: topRecommendations.map((recommendation) => ({
    title: recommendation.title,
    year: recommendation.year,
    confidence: recommendation.confidence,
    totalScore: recommendation.totalScore
  })),
  recentActivity
};

const lines = ["# Creative Lineage State Summary", ""];

lines.push("## System Counts");
lines.push("");
lines.push(`- Films: **${summary.films}**`);
lines.push(`- Ratings: **${summary.ratings}**`);
lines.push(`- Watchlist items: **${summary.watchlistItems}**`);
lines.push(`- Profile signals: **${summary.profileSignals}**`);
lines.push(`- Recommendations: **${summary.recommendations}**`);
lines.push(`- Candidate suggestions: **${summary.candidateSuggestions}**`);
lines.push(`- Activity events: **${summary.activityEvents}**`);
lines.push(`- Contributors indexed: **${summary.contributors}**`);
lines.push(`- Graph nodes: **${summary.graphNodes}**`);
lines.push(`- Graph edges: **${summary.graphEdges}**`);
lines.push("");

lines.push("## Watchlist Status");
lines.push("");

for (const [status, count] of Object.entries(statusCounts).sort()) {
  lines.push(`- ${status}: **${count}**`);
}

lines.push("");
lines.push("## Strongest Signals");
lines.push("");

for (const signal of summary.topSignals) {
  lines.push(`- **${signal.name}** — ${signal.label}; score ${signal.score}; ${signal.appearances} appearance(s)`);
}

lines.push("");
lines.push("## Top Recommendations");
lines.push("");

for (const recommendation of summary.topRecommendations) {
  lines.push(`- **${recommendation.title} (${recommendation.year})** — confidence ${recommendation.confidence}; score ${recommendation.totalScore}`);
}

lines.push("");
lines.push("## Recent Activity");
lines.push("");

if (recentActivity.length === 0) {
  lines.push("No activity recorded yet.");
} else {
  for (const event of recentActivity) {
    lines.push(`- ${event.ts}: **${event.action}** — ${event.title}`);
  }
}

lines.push("");
lines.push("## Operating Interpretation");
lines.push("");
lines.push("Creative Lineage is operating as a closed creative-lineage loop: rated films generate profile signals, profile signals score recommendations, recommendations feed the watchlist, and promotion/correction actions update ratings with an activity trail.");

fs.writeFileSync("reports/state-summary.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/state-summary.json", JSON.stringify(summary, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "reports/state-summary.md",
  json: "reports/state-summary.json"
}, null, 2));
