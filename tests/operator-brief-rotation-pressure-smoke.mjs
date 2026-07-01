import fs from "node:fs";
import { execFileSync } from "node:child_process";


try {
  execFileSync("npm", ["run", "operator:brief"], { stdio: "inherit" });

  const brief = JSON.parse(fs.readFileSync("reports/operator-brief.json", "utf8"));
  const report = fs.readFileSync("reports/operator-brief.md", "utf8");

  if (!brief.rotationPressure) {
    throw new Error("operator brief JSON missing rotationPressure.");
  }
  if (!brief.rotationPressure.recommendedRotation) {
    throw new Error("operator brief JSON missing rotationPressure.recommendedRotation.");
  }
  if (!report.includes("## Interest rotation pressure")) {
    throw new Error("operator brief markdown missing Interest rotation pressure section.");
  }

  console.log("PASS: operator brief rotation pressure smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
