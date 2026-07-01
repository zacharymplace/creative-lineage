import { execFileSync } from "node:child_process";
import fs from "node:fs";


try {
  execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

  const brief = fs.readFileSync("reports/operator-brief.md", "utf8");

  for (const expected of [
    "## Interest next",
    "Lane:",
    "Action:",
    "Source:"
  ]) {
    if (!brief.includes(expected)) {
      throw new Error(`Missing operator brief interest-next field: ${expected}`);
    }
  }

  console.log("PASS: operator brief interest next smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
