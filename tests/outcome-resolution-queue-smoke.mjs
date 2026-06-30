import fs from "node:fs";
import { execFileSync } from "node:child_process";

const jsonPath = "outcome-ledger/reports/resolution-queue.json";
const mdPath = "outcome-ledger/reports/resolution-queue.md";

execFileSync("npm", ["run", "outcome:resolution-queue"], { stdio: "inherit" });

const report = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
const md = fs.readFileSync(mdPath, "utf8");

if (report.ok !== true) throw new Error("Expected resolution queue ok=true.");
if (!Number.isInteger(report.unresolved)) throw new Error("Expected unresolved count.");
if (!Array.isArray(report.candidates)) throw new Error("Expected candidates array.");

for (const item of report.candidates) {
  if (!item.id || !item.title || !item.domain) throw new Error("Expected candidate identity fields.");
  if (!Number.isFinite(item.confidence)) throw new Error(`Expected finite confidence for ${item.id}.`);
  if (!Number.isFinite(item.score)) throw new Error(`Expected finite score for ${item.id}.`);
  if (item.score < 0) throw new Error(`Expected non-negative score for ${item.id}.`);
}

if (report.unresolved > 0 && !report.next?.id) {
  throw new Error("Expected next candidate when unresolved predictions exist.");
}

if (md.includes("NaN")) throw new Error("Resolution queue markdown must not contain NaN.");
if (!md.includes("## Queue")) throw new Error("Expected queue markdown section.");

console.log("PASS: outcome resolution queue smoke test passed.");
