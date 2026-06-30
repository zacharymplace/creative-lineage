import { execFileSync } from "node:child_process";
import fs from "node:fs";

const predictionsPath = "outcome-ledger/data/predictions.json";
const original = fs.readFileSync(predictionsPath, "utf8");

try {
  execFileSync("npm", ["run", "outcome:resolution-queue"], { stdio: "pipe" });

  const before = JSON.parse(
    fs.readFileSync("outcome-ledger/reports/resolution-queue.json", "utf8")
  );

  if (!before.next) {
    console.log("PASS: outcome resolve-next smoke test skipped; no queued outcome candidate.");
    process.exit(0);
  }

  execFileSync("npm", ["run", "outcome:resolve-next", "--", "4"], {
    stdio: "pipe"
  });

  const after = JSON.parse(
    fs.readFileSync("outcome-ledger/reports/resolution-queue.json", "utf8")
  );

  if (after.next?.id === before.next.id) {
    throw new Error("Resolution queue did not advance.");
  }

  console.log("PASS: outcome resolve-next smoke test passed.");
} finally {
  fs.writeFileSync(predictionsPath, original);

  execFileSync("npm", ["run", "outcome:check"], {
    stdio: "pipe"
  });

  execFileSync("npm", ["run", "lineage:brief"], {
    stdio: "pipe"
  });
}
