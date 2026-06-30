import { execFileSync } from "node:child_process";

const [itemId, actualRating] = process.argv.slice(2);

execFileSync(
  "node",
  ["outcome-ledger/scripts/resolve-outcome.mjs", "film", itemId, actualRating],
  { stdio: "inherit" }
);
