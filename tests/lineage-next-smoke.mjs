import { execFileSync } from "node:child_process";

execFileSync("node", ["scripts/build-watchlist-priority.mjs"], {
  stdio: "inherit"
});

const raw = execFileSync("node", ["scripts/show-next-watch.mjs", "--json"], {
  encoding: "utf8"
});

const result = JSON.parse(raw);

if (!result.ok) {
  throw new Error("Expected lineage next command to return ok.");
}

if (!result.filmId || !result.title || !result.year) {
  throw new Error("Expected lineage next output to include filmId, title, and year.");
}

if (!Number.isFinite(result.priorityScore)) {
  throw new Error("Expected lineage next output to include numeric priorityScore.");
}

if (!result.reason || !result.reason.includes(result.title)) {
  throw new Error("Expected lineage next output to include a reason referencing the title.");
}

console.log("PASS: lineage next smoke test passed.");
