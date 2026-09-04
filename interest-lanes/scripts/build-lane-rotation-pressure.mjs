import fs from "node:fs";
import path from "node:path";

const summaryPath = "interest-lanes/reports/summary.json";
const nextPath = "interest-lanes/reports/next.json";
const outJson = "interest-lanes/reports/rotation-pressure.json";
const outMd = "interest-lanes/reports/rotation-pressure.md";

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function ageDays(iso) {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

const summary = readJson(summaryPath);
const next = readJson(nextPath);

const lanes = summary.activeLanes ?? summary.lanes ?? summary.items ?? [];
if (!Array.isArray(lanes) || lanes.length === 0) {
  throw new Error("No interest lanes found in summary report.");
}

const scored = lanes.map((lane, index) => {
  const status = lane.status ?? "unknown";
  const lastTouched = lane.lastTouched ?? lane.updatedAt ?? lane.generatedAt ?? null;
  const staleAfterDays = Number(lane.staleAfterDays ?? 14);
  const age = ageDays(lastTouched);
  const stalePressure = age == null ? 2 : Math.max(0, age - staleAfterDays);
  const nextAction = lane.nextAction ?? lane.action ?? null;
  const hasReport = Boolean(lane.report);
  const isCurrentNext = lane.name === next.next?.name || lane.id === next.next?.id;

  let pressure = 0;
  // Matches build-interest-summary: a federated lane is an active lane whose
  // engine happens to live in another repo, so it earns the same base pressure.
  if (["active", "external-active"].includes(status)) pressure += 2;
  if (nextAction) pressure += 3;
  if (stalePressure > 0) pressure += stalePressure;
  if (!hasReport) pressure -= 2;
  if (isCurrentNext) pressure -= 1;
  pressure += Math.max(0, lanes.length - index) / 100;

  return {
    id: lane.id ?? null,
    name: lane.name,
    status,
    nextAction,
    report: lane.report ?? null,
    lastTouched,
    staleAfterDays,
    ageDays: age,
    stalePressure,
    isCurrentNext,
    rotationPressure: Number(pressure.toFixed(2))
  };
}).sort((a, b) => b.rotationPressure - a.rotationPressure);

const top = scored[0] ?? null;

const payload = {
  ok: true,
  generatedAt: new Date().toISOString(),
  source: {
    summary: summaryPath,
    next: nextPath
  },
  currentNext: next.next ?? null,
  recommendedRotation: top,
  lanes: scored
};

fs.mkdirSync(path.dirname(outJson), { recursive: true });
fs.writeFileSync(outJson, JSON.stringify(payload, null, 2) + "\n");

const lines = [
  "# Interest Lane Rotation Pressure",
  "",
  `Generated: ${payload.generatedAt}`,
  "",
  "## Recommended rotation",
  "",
  top
    ? `**${top.name}** — pressure ${top.rotationPressure}`
    : "No rotation candidate found.",
  "",
];

if (top?.nextAction) {
  lines.push(`- Action: ${top.nextAction}`);
}
if (top?.report) {
  lines.push(`- Source: \`${top.report}\``);
}

lines.push(
  "",
  "## Queue",
  "",
  ...scored.map((lane) => {
    const marker = lane.isCurrentNext ? " _(current next)_" : "";
    const action = lane.nextAction ? ` — ${lane.nextAction}` : "";
    return `- **${lane.name}**: pressure ${lane.rotationPressure}${marker}${action}`;
  }),
  ""
);

fs.writeFileSync(outMd, lines.join("\n"));

console.log({
  ok: true,
  report: outMd,
  json: outJson,
  recommendedRotation: top?.name ?? null
});
