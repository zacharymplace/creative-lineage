import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Run the real prediction entrypoints and persistence in a disposable fixture.
// Only upstream report generation is replaced with precomputed candidates.
const source = process.cwd();
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lineage-prediction-values-'));
const write = (name, value) => {
  const target = path.join(root, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(value, null, 2));
};
const failures = [];
const observations = [];
let passed = 0;
try {
  fs.cpSync(path.join(source, 'outcome-ledger/scripts'), path.join(root, 'outcome-ledger/scripts'), { recursive: true });
  write('package.json', { type: 'module', scripts: {
    'lineage:priority': 'node -e "0"', 'book:check': 'node -e "0"', 'music:check': 'node -e "0"'
  } });
  const cases = [
    { name: 'positive adjustment', adjustment: 0.4, calibration: 0, expected: 3.4 },
    { name: 'negative adjustment', adjustment: -0.4, calibration: 0, expected: 2.6 },
    { name: 'calibration after adjustment', adjustment: 0.4, calibration: -0.2, expected: 3.2 },
    { name: 'unmatched signal', adjustment: 0.4, unmatched: true, calibration: 0, expected: 3 },
    { name: 'upper bounds', adjustment: 0.5, calibration: 0, base: 5, expected: 5 },
    { name: 'lower bounds', adjustment: -0.5, calibration: 0, base: 1, expected: 1 }
  ];
  for (const domain of ['film', 'book', 'music']) {
    for (const c of cases) {
      const score = (c.base ?? 3) * (domain === 'music' ? 8 : 20);
      const reason = { category: 'directors', value: 'Fixture Creator', signalScore: score };
      const candidate = { filmId: 'fixture', bookId: 'fixture', releaseId: 'fixture', title: 'Fixture', year: 2000,
        score, priorityScore: score, confidence: 'C', strongestSignal: reason,
        reasons: [reason], lineageScore: score, tagScore: 0 };
      // The normal formulas couple confidence and rating. Music uses /50;
      // film and book use /100. Compute independent expected confidence here.
      const baseConfidence = Math.min(0.95, Math.max(0.1, Math.round(score / (domain === 'music' ? 50 : 100) * 100) / 100));
      const expectedConfidence = Math.round(Math.min(0.95, Math.max(0.1,
        Math.min(0.95, baseConfidence + (c.unmatched ? 0 : 0.03)) + (c.calibration ? -0.05 : 0))) * 100) / 100;
      write('reports/watchlist-priority.json', [candidate]);
      write('book-lineage/reports/recommendations.json', [candidate]);
      write('music-lineage/reports/recommendations.json', [candidate]);
      write('outcome-ledger/data/predictions.json', []);
      write('outcome-ledger/reports/adaptive-weights.json', { signalWeights: [{
        key: c.unmatched ? 'directors:Someone Else' : 'directors:Fixture Creator', adjustment: c.adjustment, confidence: 'ready'
      }] });
      write('outcome-ledger/reports/calibration-report.json', { domains: { [domain]: {
        ratingAdjustment: c.calibration, confidenceAdjustment: c.calibration ? -0.05 : 0
      } } });
      execFileSync(process.execPath, [`outcome-ledger/scripts/predict-next-${domain}.mjs`], { cwd: root, stdio: 'pipe' });
      const [prediction] = JSON.parse(fs.readFileSync(path.join(root, 'outcome-ledger/data/predictions.json'), 'utf8'));
      observations.push({ domain, case: c.name, expectedRating: c.expected, savedRating: prediction.predictedRating,
        expectedConfidence, savedConfidence: prediction.predictedConfidence, reportedAdjustment: prediction.adaptiveWeightsApplied.ratingAdjustment });
      try {
        assert.equal(prediction.predictedRating, c.expected, 'saved rating');
        assert.equal(prediction.predictedConfidence, expectedConfidence, 'saved confidence');
        assert.equal(prediction.adaptiveWeightsApplied.matchedSignals, c.unmatched ? 0 : 1, 'matched signal count');
        passed++;
      } catch (error) {
        failures.push({ domain, case: c.name, expectedRating: c.expected, savedRating: prediction.predictedRating,
          expectedConfidence, savedConfidence: prediction.predictedConfidence, message: error.message });
      }
    }
  }
  console.log(JSON.stringify({ passed, failed: failures.length, failures, observations }, null, 2));
  if (failures.length) process.exitCode = 1;
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
