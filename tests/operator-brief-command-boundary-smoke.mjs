import fs from "node:fs";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));

const forbidden = [
  "test:lineage-brief",
  "test:operator-brief-interest-lanes",
  "test:operator-brief-interest-summary",
  "test:operator-brief-interest-next"
];

for (const name of forbidden) {
  const script = pkg.scripts?.[name] ?? "";
  if (script.includes("lineage:brief")) {
    throw new Error(`${name} must use operator:brief, not lineage:brief.`);
  }
}

if (!pkg.scripts?.["operator:brief"]?.includes("interest:next")) {
  throw new Error("operator:brief must include interest:next.");
}

console.log("PASS: operator brief command boundary smoke test passed.");
