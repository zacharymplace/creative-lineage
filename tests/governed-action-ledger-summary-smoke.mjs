import { execFileSync } from "node:child_process";

const before = execFileSync("git", ["status", "--short"], { encoding: "utf8" });

const output = execFileSync("npm", ["run", "operator:governed-action:summary"], {
  encoding: "utf8"
});

const jsonStart = output.indexOf("{");
if (jsonStart === -1) throw new Error("summary output missing JSON.");

const summary = JSON.parse(output.slice(jsonStart));

if (!summary.ok) throw new Error("summary ok flag missing.");
if (summary.ledger !== "reports/governed-actions/ledger.json") {
  throw new Error(`unexpected ledger path: ${summary.ledger}`);
}
if (!Number.isInteger(summary.entries) || summary.entries < 1) {
  throw new Error(`invalid summary entry count: ${summary.entries}`);
}
if (!summary.latest || typeof summary.latest !== "object") {
  throw new Error("summary latest entry missing.");
}
if (!summary.byMode || typeof summary.byMode !== "object") {
  throw new Error("summary byMode missing.");
}
if (!summary.byLane || typeof summary.byLane !== "object") {
  throw new Error("summary byLane missing.");
}

const after = execFileSync("git", ["status", "--short"], { encoding: "utf8" });

if (after !== before) {
  throw new Error(`summary command mutated working tree:\n${after}`);
}

console.log("PASS: governed action ledger summary smoke test passed.");
execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
