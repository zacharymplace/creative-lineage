import { execFileSync } from "node:child_process";

const raw = execFileSync("npm", ["run", "outcome:status", "--", "--json"], {
  encoding: "utf8"
});

const jsonStart = raw.indexOf("{");
const status = JSON.parse(raw.slice(jsonStart));

if (!status.ok) {
  throw new Error("Expected outcome status to return ok.");
}

for (const key of ["predictions", "resolved", "unresolved"]) {
  if (!Number.isFinite(status[key])) {
    throw new Error(`Expected numeric ${key}.`);
  }
}

for (const domain of ["book", "film", "music"]) {
  if (!status.domains?.[domain]) {
    throw new Error(`Expected outcome status to include ${domain} domain.`);
  }
}

if (typeof status.calibrationReady !== "boolean") {
  throw new Error("Expected calibrationReady to be boolean.");
}

if (status.unresolved > 0 && !status.nextToResolve?.itemId) {
  throw new Error("Expected nextToResolve when unresolved predictions exist.");
}

console.log("PASS: outcome status smoke test passed.");
