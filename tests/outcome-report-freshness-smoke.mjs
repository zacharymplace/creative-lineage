import { execFileSync } from "node:child_process";

function run(command, args = []) {
  return execFileSync(command, args, { encoding: "utf8" });
}

run("npm", ["run", "outcome:dashboard"]);

const dirty = run("git", ["status", "--porcelain"])
  .split("\n")
  .filter(Boolean)
  .filter((line) =>
    line.includes("outcome-ledger/reports/") ||
    line.includes("creative-identity/reports/") ||
    line.includes("reports/operator-brief.json") ||
    line.includes("reports/operator-brief.md")
  );

if (dirty.length > 0) {
  throw new Error(
    "Expected generated reports to be fresh after outcome:dashboard.\n" +
      dirty.join("\n")
  );
}

console.log("PASS: outcome report freshness smoke test passed.");
