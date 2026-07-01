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
  if (!summary.activeLanes.some((lane) => lane.name === "Physical Builds / Robots")) {
    throw new Error("Expected physical builds lane in active summary.");
  }

  console.log("PASS: interest summary smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
