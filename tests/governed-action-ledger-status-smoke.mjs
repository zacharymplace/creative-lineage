import { execFileSync } from "node:child_process";

const output = execFileSync("npm", ["run", "operator:governed-action:status"], {
  encoding: "utf8"
});

const jsonStart = output.indexOf("{");
if (jsonStart === -1) throw new Error("status output missing JSON.");

const status = JSON.parse(output.slice(jsonStart));

if (!status.ok) throw new Error("status ok flag missing.");
if (status.ledger !== "reports/governed-actions/ledger.json") {
  throw new Error(`unexpected ledger path: ${status.ledger}`);
}
if (!Number.isInteger(status.entries)) throw new Error("entry count missing.");
if (!["empty", "fresh", "stale"].includes(status.status)) {
  throw new Error(`invalid status: ${status.status}`);
}
if (typeof status.staleHours !== "number") throw new Error("staleHours missing.");
if (status.ageHours !== null && typeof status.ageHours !== "number") {
  throw new Error("ageHours must be number or null.");
}

console.log("PASS: governed action ledger status smoke test passed.");
