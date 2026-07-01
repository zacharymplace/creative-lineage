import fs from "node:fs";
import { execFileSync } from "node:child_process";


try {
  execFileSync("node", ["scripts/build-operator-brief.mjs"], {
    stdio: "inherit"
  });

  if (!fs.existsSync("reports/operator-brief.json")) {
    throw new Error("Expected operator-brief.json to exist.");
  }

  if (!fs.existsSync("reports/operator-brief.md")) {
    throw new Error("Expected operator-brief.md to exist.");
  }

  const brief = JSON.parse(fs.readFileSync("reports/operator-brief.json", "utf8"));

  if (!brief.ok) {
    throw new Error("Expected operator brief to return ok.");
  }

  if (!brief.nextWatch?.filmId || !brief.nextWatch?.title) {
    throw new Error("Expected operator brief to include nextWatch.");
  }

  if (!brief.nextAction || !brief.nextAction.includes(brief.nextWatch.title)) {
    throw new Error("Expected operator brief to include nextAction referencing nextWatch.");
  }

  const markdown = fs.readFileSync("reports/operator-brief.md", "utf8");

  if (!markdown.includes("## Recommended next action")) {
    throw new Error("Expected operator brief Markdown to include Recommended next action section.");
  }

  console.log("PASS: lineage brief smoke test passed.");
} finally {
  execFileSync("node", ["scripts/restore-generated-artifacts.mjs"], { stdio: "inherit" });
}
