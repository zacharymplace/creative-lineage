import fs from "node:fs";

const activityLogPath = "data/activity-log.json";
const activityLog = fs.existsSync(activityLogPath)
  ? JSON.parse(fs.readFileSync(activityLogPath, "utf8"))
  : [];

const sorted = [...activityLog].sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());

const lines = ["# Creative Lineage Activity Log", ""];

if (sorted.length === 0) {
  lines.push("No activity recorded yet.");
} else {
  for (const entry of sorted) {
    lines.push(`## ${entry.action}`);
    lines.push("");
    lines.push(`Timestamp: ${entry.ts}`);
    lines.push(`Film: ${entry.title} (${entry.filmId})`);

    if (entry.rating !== undefined) {
      lines.push(`Rating: ${entry.rating}`);
    }

    if (entry.removedRating !== undefined) {
      lines.push(`Removed rating: ${entry.removedRating}`);
    }

    lines.push(`Status: ${entry.previousStatus} → ${entry.nextStatus}`);
    lines.push("");
  }
}

fs.writeFileSync("reports/activity-log.md", `${lines.join("\n")}\n`);
fs.writeFileSync("reports/activity-log.json", JSON.stringify(sorted, null, 2) + "\n");

console.log(JSON.stringify({
  ok: true,
  events: sorted.length,
  report: "reports/activity-log.md",
  json: "reports/activity-log.json"
}, null, 2));
