import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/validate-memory-profile.mjs"], { stdio: "inherit" });

console.log("PASS: memory profile smoke test passed.");
