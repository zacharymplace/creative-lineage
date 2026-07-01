import { execFileSync } from "node:child_process";
import fs from "node:fs";

execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

const briefPath = "reports/operator-brief.md";
const brief = fs.readFileSync(briefPath, "utf8");

const required = [
  "## Governed action status",
  "- Status: **",
  "- Entries: **",
  "- Age hours: **",
  "- Stale after hours: **",
  "## Recommended governed action"
];

for (const text of required) {
  if (!brief.includes(text)) {
    throw new Error(`operator brief missing governed action status text: ${text}`);
  }
}

execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });

console.log("PASS: operator brief governed action status smoke test passed.");
