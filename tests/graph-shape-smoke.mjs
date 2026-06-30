import fs from "node:fs";

const graph = JSON.parse(fs.readFileSync("reports/lineage-graph.json", "utf8"));

if (!Array.isArray(graph.nodes) || graph.nodes.length === 0) {
  throw new Error("Expected lineage graph to include nodes.");
}

if (!Array.isArray(graph.edges) || graph.edges.length === 0) {
  throw new Error("Expected lineage graph to include edges.");
}

const filmNodes = graph.nodes.filter((node) => node.type === "film");
const contributorNodes = graph.nodes.filter((node) => node.type === "contributor");

if (filmNodes.length < 1) {
  throw new Error("Expected at least one film node.");
}

if (contributorNodes.length < 1) {
  throw new Error("Expected at least one contributor node.");
}

for (const edge of graph.edges) {
  if (!graph.nodes.some((node) => node.id === edge.source)) {
    throw new Error(`Edge source missing node: ${edge.source}`);
  }

  if (!graph.nodes.some((node) => node.id === edge.target)) {
    throw new Error(`Edge target missing node: ${edge.target}`);
  }
}

console.log("PASS: lineage graph shape is valid.");
