import fs from "node:fs";
import { execFileSync } from "node:child_process";


try {
  execFileSync("npm", ["run", "interest:status"], { stdio: "pipe" });
  execFileSync("npm", ["run", "interest:summary"], { stdio: "pipe" });

  const summary = JSON.parse(fs.readFileSync("interest-lanes/reports/summary.json", "utf8"));
  const md = fs.readFileSync("interest-lanes/reports/summary.md", "utf8");

  if (!summary.ok) throw new Error("Expected summary ok.");
  if (!Array.isArray(summary.activeLanes) || summary.activeLanes.length < 1) {
    throw new Error("Expected active lanes in interest summary.");
  }
  if (!md.includes("## Active lane next actions")) {
    throw new Error("Expected active lane next actions section.");
  }
  // Naming a specific lane here would break the moment that lane is legitimately
  // put on hold. What matters is that the summary agrees with the registry.
  const registry = JSON.parse(fs.readFileSync("interest-lanes/data/registry.json", "utf8"));
  const listed = new Set(summary.activeLanes.map((lane) => lane.id));

  for (const lane of registry) {
    const shouldBeActive = ["active", "external-active"].includes(lane.status);
    if (shouldBeActive && !listed.has(lane.id)) {
      throw new Error(`Lane ${lane.id} is ${lane.status} but missing from the active summary.`);
    }
    if (!shouldBeActive && listed.has(lane.id)) {
      throw new Error(`Lane ${lane.id} is ${lane.status} but listed as active.`);
    }
  }

  console.log("PASS: interest summary smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
