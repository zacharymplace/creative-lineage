import { execFileSync } from "node:child_process";
import fs from "node:fs";


try {
  execFileSync("npm", ["run", "interest:status"], { stdio: "inherit" });
  execFileSync("npm", ["run", "interest:summary"], { stdio: "inherit" });
  execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

  const brief = fs.readFileSync("reports/operator-brief.md", "utf8");

  for (const expected of [
    "## Interest lanes",
    "interest-lanes/reports/status.json",
    "interest-lanes/reports/summary.json",
    "Summary active lanes:"
  ]) {
    if (!brief.includes(expected)) {
      throw new Error(`Operator brief missing interest summary field: ${expected}`);
    }
  }

  console.log("PASS: operator brief interest summary smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
