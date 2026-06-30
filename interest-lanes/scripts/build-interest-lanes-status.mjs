import fs from "node:fs";

const registryPath = "interest-lanes/data/registry.json";
const reportPath = "interest-lanes/reports/status.md";
const jsonPath = "interest-lanes/reports/status.json";

const lanes = JSON.parse(fs.readFileSync(registryPath, "utf8"));

const required = ["id", "name", "status", "purpose", "inputs", "outputs", "nextAction"];
const allowedStatuses = new Set(["active", "external-active", "seed", "hold"]);

for (const lane of lanes) {
  for (const key of required) {
    if (!(key in lane)) throw new Error(`Lane missing ${key}: ${lane.id ?? "unknown"}`);
  }

  if (!/^[a-z0-9-]+$/.test(lane.id)) throw new Error(`Invalid lane id: ${lane.id}`);
  if (!allowedStatuses.has(lane.status)) throw new Error(`Invalid lane status for ${lane.id}`);
  if (!Array.isArray(lane.inputs)) throw new Error(`Invalid inputs for ${lane.id}`);
  if (!Array.isArray(lane.outputs)) throw new Error(`Invalid outputs for ${lane.id}`);
}

const counts = lanes.reduce(
  (acc, lane) => {
    acc.total += 1;
    acc[lane.status] = (acc[lane.status] ?? 0) + 1;
    return acc;
  },
  { total: 0, active: 0, seed: 0, hold: 0 }
);

const nextLane =
  lanes.find((lane) => lane.status === "seed") ??
  lanes.find((lane) => lane.status === "active") ??
  lanes[0] ??
  null;

const status = {
  ok: true,
  counts,
  nextLane,
  lanes
};

const lines = [
  "# Interest Lanes Status",
  "",
  `- Total lanes: **${counts.total}**`,
  `- Active lanes: **${counts.active}**`,
  `- Seed lanes: **${counts.seed}**`,
  `- Hold lanes: **${counts.hold}**`,
  "",
  "## Next lane action",
  ""
];

if (nextLane) {
  lines.push(`- **${nextLane.name}** — ${nextLane.nextAction}`);
} else {
  lines.push("- No interest lanes registered.");
}

lines.push("", "## Lanes", "");

for (const lane of lanes) {
  lines.push(`### ${lane.name}`);
  lines.push("");
  lines.push(`- Status: **${lane.status}**`);
  lines.push(`- Purpose: ${lane.purpose}`);
  lines.push(`- Inputs: ${lane.inputs.join(", ")}`);
  lines.push(`- Outputs: ${lane.outputs.join(", ")}`);
  lines.push(`- Next action: ${lane.nextAction}`);
  if (lane.externalSystem) {
    lines.push(`- External system: **${lane.externalSystem.name}**`);
    lines.push(`- External role: ${lane.externalSystem.role}`);
  }
  if (lane.reportStatus?.nextCandidate) {
    lines.push(`- Next candidate: **${lane.reportStatus.nextCandidate.title}**`);
  }
  if (lane.reportStatus?.counts) {
    const countText = Object.entries(lane.reportStatus.counts)
      .map(([key, value]) => `${key}: ${value}`)
      .join(", ");
    lines.push(`- Lane counts: ${countText}`);
  }
  lines.push("");
}

fs.mkdirSync("interest-lanes/reports", { recursive: true });
fs.writeFileSync(reportPath, lines.join("\n"));
fs.writeFileSync(jsonPath, JSON.stringify(status, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  lanes: counts.total,
  active: counts.active,
  seed: counts.seed,
  hold: counts.hold,
  report: reportPath,
  json: jsonPath
}, null, 2));
