import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

execFileSync("npm", ["run", "database:growth:next"], { stdio: "inherit" });

const report = readFileSync("database-growth/reports/next.md", "utf8");
const data = JSON.parse(readFileSync("database-growth/reports/next.json", "utf8"));

if (!data.ok) throw new Error("database growth next JSON not ok");
if (!data.next) throw new Error("database growth next missing selected candidate");
if (!report.includes("# Database Growth Next Action")) throw new Error("database growth next report missing title");
if (!report.includes("- Source: `database-growth/ledger.schema.json`")) throw new Error("database growth next report missing source");

console.log("PASS: database growth next smoke test passed.");
