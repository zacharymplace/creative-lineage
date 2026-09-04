import fs from "node:fs";
import { execFileSync } from "node:child_process";

const REGISTRY = "interest-lanes/sources/data/registry.json";
const original = fs.readFileSync(REGISTRY, "utf8");

const rebuild = () => {
  execFileSync("npm", ["run", "sources:status"], { stdio: "ignore" });
  execFileSync("npm", ["run", "operator:brief"], { stdio: "ignore" });
  return fs.readFileSync("reports/operator-brief.md", "utf8");
};

try {
  const brief = rebuild();

  for (const expected of [
    "## Sources",
    "Sources:",
    "Lanes with no upstream supply:",
    "Sweeps due:",
    "interest-lanes/sources/reports/status.json"
  ]) {
    if (!brief.includes(expected)) {
      throw new Error(`Operator brief missing sources field: ${expected}`);
    }
  }

  // A never-swept source is always due, regardless of cadence.
  if (!/never swept/.test(brief)) {
    throw new Error("Operator brief must flag never-swept sources as due.");
  }

  // A source that cannot promote must not appear in the due list.
  const registryNow = JSON.parse(original);
  const dueNow = brief
    .split("## Sources")[1]
    .split("## Database growth")[0]
    .split("\n")
    .filter((line) => line.startsWith("- **"));
  for (const source of registryNow.filter((entry) => entry.status !== "active")) {
    if (dueNow.some((line) => line.includes(`**${source.name}** (`))) {
      throw new Error(`${source.id} is ${source.status} but listed as a due sweep.`);
    }
  }

  // The report stores dueAt only; the brief is what decides overdue. A source
  // swept today must drop out of the due list even though the report is unchanged
  // in shape — that separation is the whole reason the report stays deterministic.
  const sources = JSON.parse(original);
  const target = sources.find((source) => source.id === "cosmos");
  target.lastReviewedAt = new Date().toISOString();
  fs.writeFileSync(REGISTRY, `${JSON.stringify(sources, null, 2)}\n`);

  const afterSweep = rebuild();
  const dueLines = afterSweep
    .split("## Sources")[1]
    .split("## Database growth")[0]
    .split("\n")
    .filter((line) => line.startsWith("- **"));

  if (dueLines.some((line) => line.includes("**Cosmos** ("))) {
    throw new Error("A source swept today must not appear in the brief's due list.");
  }
  // Must itself still be due, or its absence proves nothing.
  const otherActive = registryNow.find(
    (entry) => entry.status === "active" && entry.id !== "cosmos" && !entry.lastReviewedAt
  );
  if (!otherActive) {
    throw new Error("Expected another active, unswept source to compare against.");
  }
  if (!dueLines.some((line) => line.includes(`**${otherActive.name}** (`))) {
    throw new Error("Sweeping one source must not remove the others from the due list.");
  }
} finally {
  fs.writeFileSync(REGISTRY, original);
  execFileSync("npm", ["run", "sources:status"], { stdio: "ignore" });
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}

console.log("PASS: operator brief sources smoke test passed.");
