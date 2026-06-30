import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "outcome:resolution-queue"], { stdio: "inherit" });
execFileSync("npm", ["run", "lineage:brief"], { stdio: "inherit" });

const briefJson = JSON.parse(fs.readFileSync("reports/operator-brief.json", "utf8"));
const briefMd = fs.readFileSync("reports/operator-brief.md", "utf8");
const queue = JSON.parse(fs.readFileSync("outcome-ledger/reports/resolution-queue.json", "utf8"));

if (!queue.next) throw new Error("Expected resolution queue to have a next candidate.");
if (!briefMd.includes("## Outcome resolution queue")) {
  throw new Error("Operator brief must include outcome resolution queue section.");
}
if (!briefMd.includes(`Next resolution: **${queue.next.title}**`)) {
  throw new Error("Operator brief must surface the next resolution title.");
}
if (!briefMd.includes(`Domain: **${queue.next.domain}**`)) {
  throw new Error("Operator brief must surface the next resolution domain.");
}
if (!briefMd.includes("outcome-ledger/reports/resolution-queue.json")) {
  throw new Error("Operator brief must link to the resolution queue source report.");
}
if (briefMd.includes("NaN")) {
  throw new Error("Operator brief resolution queue section must not contain NaN.");
}

console.log("PASS: operator brief resolution queue smoke test passed.");
