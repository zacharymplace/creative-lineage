import fs from "node:fs";
import { execFileSync } from "node:child_process";

const ratingsPath = "data/ratings.json";
const originalRatings = fs.readFileSync(ratingsPath, "utf8");

let failed = false;

try {
  try {
    execFileSync(
      "node",
      [
        "scripts/apply-letterboxd-ratings.mjs",
        "reports/letterboxd-import-preview.json"
      ],
      { stdio: "pipe" }
    );
  } catch {
    failed = true;
  }

  if (!failed) {
    throw new Error("Expected apply command to refuse mutation without --confirm.");
  }

  const after = fs.readFileSync(ratingsPath, "utf8");

  if (after !== originalRatings) {
    throw new Error("Ratings changed despite missing --confirm.");
  }

  console.log("PASS: Letterboxd apply guard passed.");
} finally {
  fs.writeFileSync(ratingsPath, originalRatings);
}
