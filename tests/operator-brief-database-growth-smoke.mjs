import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

const briefPath = "reports/operator-brief.md";
const brief = fs.readFileSync(briefPath, "utf8");

const required = [
  "## Database growth",
  "- Entries: **",
  "- Active: **",
  "- Source: `database-growth/reports/status.json`",
  "## Outcome resolution queue"
];

for (const text of required) {
  if (!brief.includes(text)) {
    throw new Error(`operator brief missing database growth text: ${text}`);
  }
}

if (brief.includes("**undefined**")) {
  throw new Error("operator brief rendered undefined database growth label");
}

execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });

console.log("PASS: operator brief database growth smoke test passed.");

for (const snippet of [
  "Selected next:",
  "Next action:",
  "Next source: `database-growth/reports/next.json`"
]) {
  if (!text.includes(snippet)) {
    throw new Error(`operator brief missing database growth next text: ${snippet}`);
  }
}
