import fs from "node:fs";
import { execFileSync } from "node:child_process";


try {
  execFileSync("npm", ["run", "interest:summary"], { stdio: "inherit" });
  execFileSync("npm", ["run", "interest:next"], { stdio: "inherit" });
  execFileSync("npm", ["run", "interest:rotation-pressure"], { stdio: "inherit" });

  const report = fs.readFileSync("interest-lanes/reports/rotation-pressure.md", "utf8");
  const json = JSON.parse(fs.readFileSync("interest-lanes/reports/rotation-pressure.json", "utf8"));

  if (!json.ok) throw new Error("rotation pressure JSON not ok.");
  if (!json.recommendedRotation) throw new Error("missing recommendedRotation.");
  if (!Array.isArray(json.lanes) || json.lanes.length === 0) {
    throw new Error("rotation pressure lanes missing.");
  }
  if (!report.includes("## Recommended rotation")) {
    throw new Error("rotation pressure report missing recommended section.");
  }
  if (!report.includes("## Queue")) {
    throw new Error("rotation pressure report missing queue.");
  }

  console.log("PASS: interest rotation pressure smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
