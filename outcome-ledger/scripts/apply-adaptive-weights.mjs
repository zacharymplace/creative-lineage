import fs from "node:fs";

function signalKey(signal) {
  if (!signal) return null;

  const category = signal.category ?? signal.role ?? "signal";
  const value = signal.value ?? signal.name ?? signal.title ?? null;

  if (!value) return null;

  return `${category}:${value}`;
}

export function loadAdaptiveWeights(path = "outcome-ledger/reports/adaptive-weights.json") {
  if (!fs.existsSync(path)) return null;
  return JSON.parse(fs.readFileSync(path, "utf8"));
}

export function applyAdaptiveWeights({
  predictedRating,
  predictedConfidence,
  reasoning,
  adaptiveWeights
}) {
  const weights = adaptiveWeights?.signalWeights ?? [];

  if (!weights.length || !(reasoning ?? []).length) {
    return {
      predictedRating,
      predictedConfidence,
      adaptiveWeightsApplied: {
        matchedSignals: 0,
        ratingAdjustment: 0,
        confidenceAdjustment: 0
      }
    };
  }

  const byKey = new Map(weights.map((entry) => [entry.key, entry]));

  const matched = (reasoning ?? [])
    .map((signal) => byKey.get(signalKey(signal)))
    .filter(Boolean);

  if (!matched.length) {
    return {
      predictedRating,
      predictedConfidence,
      adaptiveWeightsApplied: {
        matchedSignals: 0,
        ratingAdjustment: 0,
        confidenceAdjustment: 0
      }
    };
  }

  const rawRatingAdjustment =
    matched.reduce((sum, entry) => sum + entry.adjustment, 0) / matched.length;

  const ratingAdjustment = Math.max(-0.5, Math.min(0.5, rawRatingAdjustment));
  const confidenceAdjustment = matched.some((entry) => entry.confidence === "ready") ? 0.03 : 0.01;

  return {
    predictedRating: Math.round(Math.min(5, Math.max(1, predictedRating + ratingAdjustment)) * 10) / 10,
    predictedConfidence: Math.round(Math.min(0.95, Math.max(0.1, predictedConfidence + confidenceAdjustment)) * 100) / 100,
    adaptiveWeightsApplied: {
      matchedSignals: matched.length,
      ratingAdjustment: Math.round(ratingAdjustment * 100) / 100,
      confidenceAdjustment
    }
  };
}
