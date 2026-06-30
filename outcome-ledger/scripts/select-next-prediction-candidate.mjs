import {
  findUnresolvedPrediction,
  readPredictions
} from "./prediction-ledger.mjs";

function itemIdForDomain(candidate, domain) {
  if (domain === "book") return candidate.bookId;
  if (domain === "film") return candidate.filmId;
  if (domain === "music") return candidate.releaseId;

  throw new Error(`Unsupported domain: ${domain}`);
}

export function selectNextPredictionCandidate(candidates, domain, options = {}) {
  const predictions = options.predictions ?? readPredictions();

  const available = candidates.find((candidate) => {
    const itemId = itemIdForDomain(candidate, domain);
    return !findUnresolvedPrediction(predictions, domain, itemId);
  });

  if (!available) {
    return {
      ok: false,
      candidate: null,
      skipped: candidates.length,
      reason: "No candidate without unresolved prediction."
    };
  }

  const selectedItemId = itemIdForDomain(available, domain);
  const skipped = candidates.findIndex((candidate) => itemIdForDomain(candidate, domain) === selectedItemId);

  return {
    ok: true,
    candidate: available,
    skipped,
    reason: skipped > 0
      ? `Skipped ${skipped} candidate(s) with unresolved predictions.`
      : "Selected top candidate."
  };
}
