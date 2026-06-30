import fs from "node:fs";

const films = JSON.parse(fs.readFileSync("data/films.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("data/ratings.json", "utf8"));

const ratingByFilmId = new Map(ratings.map((entry) => [entry.filmId, entry.rating]));

const categories = {
  productionCompanies: "Production Company",
  producers: "Producer",
  directors: "Director",
  writers: "Writer",
  cinematographers: "Cinematographer",
  editors: "Editor",
  composers: "Composer"
};

function contributorId(category, name) {
  return `${category}:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

const nodeMap = new Map();
const edgeMap = new Map();

for (const film of films) {
  const filmNodeId = `film:${film.id}`;
  const rating = ratingByFilmId.get(film.id) ?? null;

  nodeMap.set(filmNodeId, {
    id: filmNodeId,
    type: "film",
    label: film.title,
    title: film.title,
    year: film.year,
    rating
  });

  for (const [category, roleLabel] of Object.entries(categories)) {
    for (const name of film[category] ?? []) {
      const contributorNodeId = contributorId(category, name);

      if (!nodeMap.has(contributorNodeId)) {
        nodeMap.set(contributorNodeId, {
          id: contributorNodeId,
          type: "contributor",
          label: name,
          name,
          category,
          roleLabel
        });
      }

      const edgeId = `${contributorNodeId}->${filmNodeId}`;
      edgeMap.set(edgeId, {
        id: edgeId,
        source: contributorNodeId,
        target: filmNodeId,
        relation: "contributed_to",
        category,
        roleLabel,
        contributor: name,
        filmId: film.id,
        filmTitle: film.title,
        filmYear: film.year,
        rating
      });
    }
  }
}

const nodes = [...nodeMap.values()].sort((a, b) => a.id.localeCompare(b.id));
const edges = [...edgeMap.values()].sort((a, b) => a.source.localeCompare(b.source) || a.target.localeCompare(b.target));

const contributorCount = nodes.filter((node) => node.type === "contributor").length;
const filmCount = nodes.filter((node) => node.type === "film").length;

const graph = {
  meta: {
    generatedAt: new Date().toISOString(),
    filmCount,
    contributorCount,
    nodeCount: nodes.length,
    edgeCount: edges.length
  },
  nodes,
  edges
};

const roleCounts = edges.reduce((counts, edge) => {
  counts[edge.roleLabel] = (counts[edge.roleLabel] ?? 0) + 1;
  return counts;
}, {});

const topContributorEdges = [...nodes]
  .filter((node) => node.type === "contributor")
  .map((node) => ({
    id: node.id,
    name: node.name,
    roleLabel: node.roleLabel,
    edgeCount: edges.filter((edge) => edge.source === node.id).length
  }))
  .sort((a, b) => b.edgeCount - a.edgeCount || a.name.localeCompare(b.name))
  .slice(0, 20);

const lines = ["# Creative Lineage Graph Report", ""];

lines.push("## Graph Counts");
lines.push("");
lines.push(`- Film nodes: **${filmCount}**`);
lines.push(`- Contributor nodes: **${contributorCount}**`);
lines.push(`- Total nodes: **${nodes.length}**`);
lines.push(`- Contributor-to-film edges: **${edges.length}**`);
lines.push("");

lines.push("## Edge Counts by Role");
lines.push("");
for (const [role, count] of Object.entries(roleCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
  lines.push(`- ${role}: **${count}**`);
}
lines.push("");

lines.push("## Most Connected Contributors");
lines.push("");
for (const contributor of topContributorEdges) {
  lines.push(`- **${contributor.name}** — ${contributor.roleLabel}; ${contributor.edgeCount} edge(s)`);
}
lines.push("");

lines.push("## Visualization Contract");
lines.push("");
lines.push("`reports/lineage-graph.json` contains `nodes` and `edges` for future graph visualization. Contributor nodes connect to film nodes through `contributed_to` edges. Edges include role category, film metadata, and rating when available.");

fs.writeFileSync("reports/lineage-graph.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/lineage-graph.json", JSON.stringify(graph, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  nodes: nodes.length,
  edges: edges.length,
  report: "reports/lineage-graph.md",
  json: "reports/lineage-graph.json"
}, null, 2));
