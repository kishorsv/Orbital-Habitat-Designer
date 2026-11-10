import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLayoutScore } from './scoringEngine';
import { validateHabitat } from './validationEngine';
import { INITIAL_MISSION, INITIAL_ZONES } from '../constants';

test('calculates deterministic layout score for baseline mission', () => {
  const summary = validateHabitat(INITIAL_MISSION, INITIAL_ZONES);
  const score = calculateLayoutScore(summary);

  assert.ok(score.totalScore >= 0 && score.totalScore <= 100, 'Score should be between 0 and 100');
  assert.ok(score.breakdown.emergencyAccessibility.score > 0, 'Accessibility score should be positive');
  assert.ok(score.breakdown.volumeEfficiency.score > 0, 'Volume efficiency should be positive');
});

test('handles empty zones gracefully without errors', () => {
  const summary = validateHabitat(INITIAL_MISSION, []);
  const score = calculateLayoutScore(summary);

  assert.ok(typeof score.totalScore === 'number' && !isNaN(score.totalScore), 'Score should be a valid number');
  assert.ok(score.totalScore >= 0 && score.totalScore <= 100, 'Score should be between 0 and 100');
});
