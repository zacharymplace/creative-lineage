import fs from "node:fs";

const ledgerPath = "reports/governed-actions/ledger.json";
const staleHours = Number(process.env.GOVERNED_ACTION_STALE_HOURS ?? 24);

if (!fs.existsSync(ledgerPath)) {
  throw new Error(`Missing governed action ledger: ${ledgerPath}`);
}

const ledger = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
const entries = Array.isArray(ledger.entries) ? ledger.entries : [];
const latest = entries.at(-1) ?? null;

const latestAt = latest?.recordedAt ? new Date(latest.recordedAt) : null;
const ageHours = latestAt ? (Date.now() - latestAt.getTime()) / 36e5 : null;
const status = !latest ? "empty" : ageHours > staleHours ? "stale" : "fresh";

console.log(JSON.stringify({
  ok: true,
  ledger: ledgerPath,
  entries: entries.length,
  status,
  staleHours,
  ageHours: ageHours === null ? null : Number(ageHours.toFixed(2)),
  latest
}, null, 2));
