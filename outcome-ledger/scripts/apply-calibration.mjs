export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function round(value) {
  return Math.round(value * 100) / 100;
}

export function applyCalibration({ domain, predictedRating, predictedConfidence, calibration }) {
  const domainCalibration = calibration?.domains?.[domain] ?? {};
  const ratingAdjustment = Number(domainCalibration.ratingAdjustment ?? 0);
  const confidenceAdjustment = Number(domainCalibration.confidenceAdjustment ?? 0);

  return {
    predictedRating: round(clamp(predictedRating + ratingAdjustment, 1, 5)),
    predictedConfidence: round(clamp(predictedConfidence + confidenceAdjustment, 0.1, 0.95)),
    calibrationApplied: {
      domain,
      ratingAdjustment,
      confidenceAdjustment
    }
  };
}
