import { execFileSync } from "node:child_process";

const status = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim();

if (status) {
  throw new Error(`CI cleanliness gate failed. Working tree is dirty:\n${status}`);
}

console.log("PASS: CI cleanliness gate passed.");
