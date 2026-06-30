import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

const brief = JSON.parse(fs.readFileSync("reports/operator-brief.json", "utf8"));
const report = fs.readFileSync("reports/operator-brief.md", "utf8");

if (!brief.governedAction) throw new Error("operator brief missing governedAction.");
if (!["rotate", "continue"].includes(brief.governedAction.mode)) {
  throw new Error(`invalid governed action mode: ${brief.governedAction.mode}`);
}
if (!brief.governedAction.lane) throw new Error("governed action missing lane.");
if (!brief.governedAction.action) throw new Error("governed action missing action.");
if (!brief.governedAction.reason) throw new Error("governed action missing reason.");
if (!report.includes("## Recommended governed action")) {
  throw new Error("operator brief missing governed action section.");
}

console.log("PASS: operator brief governed action smoke test passed.");
