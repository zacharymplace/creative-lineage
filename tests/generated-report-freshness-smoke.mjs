import { execFileSync } from "node:child_process";

const allowed = new Set([
  "creative-identity/reports/creative-identity.json",
  "creative-identity/reports/creative-identity.md",
  "interest-lanes/physical-builds/reports/status.json",
  "interest-lanes/places/reports/status.json",
  "outcome-ledger/reports/confidence-accuracy.json",
  "outcome-ledger/reports/domain-balance.json",
  "outcome-ledger/reports/stale-predictions.json"
]);

const status = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" })
  .trim()
  .split("\n")
  .filter(Boolean);

const dirty = status
  .map(line => line.slice(3))
  .filter(path => allowed.has(path));

if (dirty.length) {
  throw new Error(`Generated reports left dirty:\n${dirty.join("\n")}`);
}

console.log("PASS: generated report freshness smoke test passed.");
execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
