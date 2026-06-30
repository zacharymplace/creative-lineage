import fs from "node:fs";

const profile = JSON.parse(fs.readFileSync("reports/lineage-profile.json", "utf8"));

const strongest = profile
  .filter((signal) => signal.category !== "tags")
  .slice(0, 12);

const lines = ["# Creative Lineage Candidate Research Suggestions", ""];

for (const signal of strongest) {
  lines.push(`## ${signal.name}`);
  lines.push("");
  lines.push(`Signal: **${signal.label}**`);
  lines.push(`Score: **${signal.score.toFixed(1)}**`);
  lines.push("");
  lines.push("Research next:");
  lines.push(`- More films connected to ${signal.name}`);
  lines.push(`- Adjacent collaborators who repeatedly work with ${signal.name}`);
  lines.push(`- Earlier/later career phases for ${signal.name}`);
  lines.push("");
}

fs.writeFileSync("reports/candidate-suggestions.md", `${lines.join("\n")}\n`);

console.log(JSON.stringify({
  ok: true,
  suggestions: strongest.length,
  report: "reports/candidate-suggestions.md"
}, null, 2));
