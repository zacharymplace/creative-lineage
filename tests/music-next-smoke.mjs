import { execFileSync } from "node:child_process";

execFileSync("npm", ["run", "music:check"], {
  stdio: "inherit"
});

const raw = execFileSync("node", ["music-lineage/scripts/show-next-music.mjs", "--json"], {
  encoding: "utf8"
});

const result = JSON.parse(raw);

if (!result.ok) {
  throw new Error("Expected music next command to return ok.");
}

if (!result.releaseId || !result.title) {
  throw new Error("Expected music next output to include releaseId and title.");
}

if (!Array.isArray(result.artists) || result.artists.length === 0) {
  throw new Error("Expected music next output to include artists.");
}

if (!Number.isFinite(result.score)) {
  throw new Error("Expected music next output to include numeric score.");
}

if (!result.strongestSignal?.category || !result.strongestSignal?.value) {
  throw new Error("Expected music next output to include strongestSignal.");
}

console.log("PASS: music next smoke test passed.");
