import fs from "node:fs";

const path = "reports/operator-brief.json";

if (!fs.existsSync(path)) {
  console.error("Missing reports/operator-brief.json. Run npm run operator:brief first.");
  process.exit(1);
}

const brief = JSON.parse(fs.readFileSync(path, "utf8"));
const action = brief.governedAction;

if (!action) {
  console.error("Missing governedAction in operator brief.");
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  mode: action.mode,
  currentNext: action.currentNext,
  currentNextPressure: action.currentNextPressure,
  recommendedLane: action.recommendedLane,
  recommendedPressure: action.recommendedPressure,
  delta: action.delta,
  threshold: action.threshold,
  lane: action.lane,
  action: action.action,
  reason: action.reason
}, null, 2));
