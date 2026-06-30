import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/show-contributor.mjs", "Alex Garland"], {
  stdio: "inherit"
});

const detail = JSON.parse(fs.readFileSync("reports/contributor-detail.json", "utf8"));

const roles = new Set(detail.map((entry) => entry.roleLabel));

if (!roles.has("Director")) {
  throw new Error("Expected Alex Garland contributor lookup to include Director.");
}

if (!roles.has("Writer")) {
  throw new Error("Expected Alex Garland contributor lookup to include Writer.");
}

console.log("PASS: contributor lookup smoke test passed.");
