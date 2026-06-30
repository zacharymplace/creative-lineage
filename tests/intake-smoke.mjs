import fs from "node:fs";
import { execFileSync } from "node:child_process";

const filmsPath = "data/films.json";
const watchlistPath = "data/watchlist.json";

const originalFilms = fs.readFileSync(filmsPath, "utf8");
const originalWatchlist = fs.readFileSync(watchlistPath, "utf8");

try {
  execFileSync(
    "node",
    ["scripts/add-film-candidate.mjs", "tests/fixtures/intake-valid.json"],
    { stdio: "inherit" }
  );

  const films = JSON.parse(fs.readFileSync(filmsPath, "utf8"));

  if (!films.some(f => f.id === "test-film-intake-smoke")) {
    throw new Error("Valid intake did not add film.");
  }

  const watchlist = JSON.parse(fs.readFileSync(watchlistPath, "utf8"));

  if (!watchlist.some(w => w.filmId === "test-film-intake-smoke")) {
    throw new Error("Valid intake did not add watchlist entry.");
  }

  let failed = false;

  try {
    execFileSync(
      "node",
      ["scripts/add-film-candidate.mjs", "tests/fixtures/intake-invalid.json"],
      { stdio: "pipe" }
    );
  } catch {
    failed = true;
  }

  if (!failed) {
    throw new Error("Invalid intake should fail.");
  }

  console.log("PASS: intake smoke test passed.");
} finally {
  fs.writeFileSync(filmsPath, originalFilms);
  fs.writeFileSync(watchlistPath, originalWatchlist);
}
