import { execFileSync } from "node:child_process";
import fs from "node:fs";


try {
  execFileSync("npm", ["run", "interest:status"], { stdio: "inherit" });
  execFileSync("npm", ["run", "interest:summary"], { stdio: "inherit" });
  execFileSync("npm", ["run", "interest:next"], { stdio: "inherit" });

  const next = JSON.parse(fs.readFileSync("interest-lanes/reports/next.json", "utf8"));
  const md = fs.readFileSync("interest-lanes/reports/next.md", "utf8");

  if (!next.ok) throw new Error("Expected interest next report ok.");
  if (!next.next?.name) throw new Error("Expected next lane name.");
  if (!Array.isArray(next.candidates) || next.candidates.length < 1) {
    throw new Error("Expected interest next candidate queue.");
  }
  if (!md.includes("# Interest Lanes Next Action")) {
    throw new Error("Expected interest next markdown heading.");
  }

  console.log("PASS: interest next smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
