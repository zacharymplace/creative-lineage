import fs from "node:fs";
import { execFileSync } from "node:child_process";


try {
  execFileSync("npm", ["run", "interest:status"], { stdio: "inherit" });
  execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

  const briefMd = fs.readFileSync("reports/operator-brief.md", "utf8");

  for (const expected of [
    "## Interest lanes",
    "Total lanes:",
    "Active:",
    "Seed:",
    "Next lane:",
    "interest-lanes/reports/status.json"
  ]) {
    if (!briefMd.includes(expected)) {
      throw new Error(`Operator brief missing interest lane field: ${expected}`);
    }
  }

  console.log("PASS: operator brief interest lanes smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
