import { execFileSync } from "node:child_process";
import fs from "node:fs";

const actualRating = process.argv[2];

if (!actualRating) {
  throw new Error("Usage: node outcome-ledger/scripts/resolve-next-outcome.mjs <actual-rating>");
}

const queuePath = "outcome-ledger/reports/resolution-queue.json";

execFileSync("node", ["outcome-ledger/scripts/build-resolution-queue.mjs"], {
  stdio: "inherit"
});

const queue = JSON.parse(fs.readFileSync(queuePath, "utf8"));
const next = queue.next;

if (!next) {
  throw new Error("No next outcome resolution candidate found.");
}

execFileSync(
  "node",
  [
    "outcome-ledger/scripts/resolve-outcome.mjs",
    next.domain,
    next.id.split(":")[1],
    actualRating
  ],
  { stdio: "inherit" }
);

execFileSync("node", ["outcome-ledger/scripts/build-resolution-queue.mjs"], {
  stdio: "inherit"
});

console.log(JSON.stringify({
  ok: true,
  resolved: next.title,
  domain: next.domain,
  actualRating: Number(actualRating)
}, null, 2));
