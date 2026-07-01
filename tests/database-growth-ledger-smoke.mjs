import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/validate-database-growth-ledger.mjs"], { stdio: "inherit" });

console.log("PASS: database growth ledger smoke test passed.");
