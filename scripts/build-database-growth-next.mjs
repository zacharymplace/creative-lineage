import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const ledgerPath = "database-growth/ledger.schema.json";
const reportPath = "database-growth/reports/next.md";
const jsonPath = "database-growth/reports/next.json";

const ledger = JSON.parse(readFileSync(ledgerPath, "utf8"));
const entries = Array.isArray(ledger.entries) ? ledger.entries : [];

const active = entries.filter((entry) => entry.status === "active");

const scored = active
  .map((entry) => {
    const impact = Number(entry.impact ?? 0);
    const confidence = Number(entry.confidence ?? 0);
    const effort = Number(entry.effort ?? 1);
    const score = impact + confidence - effort;

    return {
      id: entry.id,
      title: entry.title,
      status: entry.status,
      source: entry.source,
      nextAction: entry.nextAction,
      impact,
      confidence,
      effort,
      score
    };
  })
  .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

const next = scored[0] ?? null;

mkdirSync("database-growth/reports", { recursive: true });

writeFileSync(
  jsonPath,
  JSON.stringify(
    {
      ok: true,
      source: ledgerPath,
      active: active.length,
      candidates: scored.length,
      next
    },
    null,
    2
  ) + "\n"
);

writeFileSync(
  reportPath,
  [
    "# Database Growth Next Action",
    "",
    `- Source: \`${ledgerPath}\``,
    `- Active entries: ${active.length}`,
    `- Candidates: ${scored.length}`,
    "",
    next
      ? [
          "## Next",
          "",
          `- ID: ${next.id}`,
          `- Title: ${next.title}`,
          `- Score: ${next.score}`,
          `- Action: ${next.nextAction ?? "Not specified"}`
        ].join("\n")
      : "## Next\n\nNo active database growth candidate found.",
    ""
  ].join("\n")
);

console.log(
  JSON.stringify(
    {
      ok: true,
      report: reportPath,
      json: jsonPath,
      next: next?.id ?? null
    },
    null,
    2
  )
);
