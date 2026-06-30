import fs from "node:fs";

const registry = JSON.parse(fs.readFileSync("interest-lanes/physical-builds/data/registry.json", "utf8"));

const devices = registry.devices ?? [];
const missions = registry.missions ?? [];
const constraints = registry.constraints ?? [];

const signalScores = new Map();

for (const device of devices) {
  for (const signal of device.signals ?? []) {
    signalScores.set(signal, (signalScores.get(signal) ?? 0) + 1);
  }
}

for (const mission of missions) {
  for (const signal of mission.signals ?? []) {
    signalScores.set(signal, (signalScores.get(signal) ?? 0) + mission.priority);
  }
}

const topSignals = [...signalScores.entries()]
  .map(([signal, score]) => ({ signal, score }))
  .sort((a, b) => b.score - a.score || a.signal.localeCompare(b.signal))
  .slice(0, 12);

const nextMission = [...missions].sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name))[0] ?? null;

const status = {
  ok: true,
  lane: "Physical Builds / Robots",
  counts: {
    devices: devices.length,
    missions: missions.length,
    constraints: constraints.length,
    signals: signalScores.size
  },
  nextCandidate: nextMission
    ? {
        title: nextMission.name,
        id: nextMission.id,
        priority: nextMission.priority,
        devices: nextMission.devices
      }
    : null,
  topSignals,
  constraints,
  generatedAt: new Date().toISOString()
};

const lines = [
  "# Physical Builds / Robots Lane Status",
  "",
  `- Devices: **${status.counts.devices}**`,
  `- Missions: **${status.counts.missions}**`,
  `- Constraints: **${status.counts.constraints}**`,
  `- Signals: **${status.counts.signals}**`,
  "",
  "## Next mission",
  ""
];

if (status.nextCandidate) {
  lines.push(`**${status.nextCandidate.title}**`);
  lines.push("");
  lines.push(`Priority: **${status.nextCandidate.priority}**`);
  lines.push(`Devices: ${status.nextCandidate.devices.join(", ")}`);
} else {
  lines.push("No mission candidate found.");
}

lines.push("", "## Top signals", "");

for (const item of topSignals) {
  lines.push(`- **${item.signal}** — ${item.score}`);
}

lines.push("", "## Constraints", "");

for (const constraint of constraints) {
  lines.push(`- ${constraint}`);
}

fs.writeFileSync("interest-lanes/physical-builds/reports/status.json", JSON.stringify(status, null, 2) + "\n");
fs.writeFileSync("interest-lanes/physical-builds/reports/status.md", lines.join("\n") + "\n");

console.log(JSON.stringify({
  ok: true,
  report: "interest-lanes/physical-builds/reports/status.md",
  json: "interest-lanes/physical-builds/reports/status.json",
  devices: status.counts.devices,
  missions: status.counts.missions
}, null, 2));
