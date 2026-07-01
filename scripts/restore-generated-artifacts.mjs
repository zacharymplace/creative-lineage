import { execFileSync } from "node:child_process";

const paths = [
  "creative-identity/reports/creative-identity.json",
  "creative-identity/reports/creative-identity.md",
  "interest-lanes/physical-builds/reports/status.json",
  "interest-lanes/places/reports/status.json",
  "outcome-ledger/reports/confidence-accuracy.json",
  "outcome-ledger/reports/domain-balance.json",
  "outcome-ledger/reports/stale-predictions.json",
  "database-growth/reports/status.json"
];

execFileSync("git", ["restore", ...paths], { stdio: "inherit" });
