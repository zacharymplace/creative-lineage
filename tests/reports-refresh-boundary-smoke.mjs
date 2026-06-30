import fs from "node:fs";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const refresh = pkg.scripts?.["reports:refresh"] ?? "";

const required = [
  "npm run check",
  "npm run operator:brief",
  "npm run outcome:check",
  "npm run identity:build",
  "npm run games:status",
  "npm run visual-culture:status",
  "npm run physical-builds:status",
  "npm run places:status"
];

for (const cmd of required) {
  if (!refresh.includes(cmd)) {
    throw new Error(`reports:refresh missing required command: ${cmd}`);
  }
}

const freshness = pkg.scripts?.["test:outcome-report-freshness"] ?? "";
if (!freshness.includes("reports:refresh")) {
  throw new Error("test:outcome-report-freshness must run reports:refresh first.");
}

console.log("PASS: reports refresh boundary smoke test passed.");
