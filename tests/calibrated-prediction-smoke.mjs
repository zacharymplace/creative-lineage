import { applyCalibration } from "../outcome-ledger/scripts/apply-calibration.mjs";

const calibration = {
  domains: {
    book: {
      ratingAdjustment: 0.5,
      confidenceAdjustment: 0.05
    },
    film: {
      ratingAdjustment: 10,
      confidenceAdjustment: 10
    },
    music: {
      ratingAdjustment: -10,
      confidenceAdjustment: -10
    }
  }
};

const book = applyCalibration({
  domain: "book",
  predictedRating: 3.5,
  predictedConfidence: 0.71,
  calibration
});

if (book.predictedRating !== 4) {
  throw new Error(`Expected calibrated book rating to be 4, received ${book.predictedRating}.`);
}

if (book.predictedConfidence !== 0.76) {
  throw new Error(`Expected calibrated book confidence to be 0.76, received ${book.predictedConfidence}.`);
}

if (book.calibrationApplied.ratingAdjustment !== 0.5) {
  throw new Error("Expected book rating adjustment to be recorded.");
}

if (book.calibrationApplied.confidenceAdjustment !== 0.05) {
  throw new Error("Expected book confidence adjustment to be recorded.");
}

const film = applyCalibration({
  domain: "film",
  predictedRating: 4.9,
  predictedConfidence: 0.94,
  calibration
});

if (film.predictedRating !== 5) {
  throw new Error("Expected calibrated film rating to clamp at 5.");
}

if (film.predictedConfidence !== 0.95) {
  throw new Error("Expected calibrated film confidence to clamp at 0.95.");
}

const music = applyCalibration({
  domain: "music",
  predictedRating: 1.2,
  predictedConfidence: 0.12,
  calibration
});

if (music.predictedRating !== 1) {
  throw new Error("Expected calibrated music rating to clamp at 1.");
}

if (music.predictedConfidence !== 0.1) {
  throw new Error("Expected calibrated music confidence to clamp at 0.1.");
}

console.log("PASS: calibrated prediction smoke test passed.");
