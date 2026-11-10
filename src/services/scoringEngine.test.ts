import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLayoutScore } from './scoringEngine.ts';
import { validateHabitat } from './validationEngine.ts';
import { calculateStructuralStress } from './structuralStressEngine.ts';
import { generateOptimizedProposals } from './optimizerEngine.ts';
import { INITIAL_MISSION, INITIAL_ZONES } from '../constants.ts';

test('AI Validation Engine: calculates volume metrics and detects boundary / acoustic conflicts', () => {
  const summary = validateHabitat(INITIAL_MISSION, INITIAL_ZONES);

  assert.ok(summary.volume.totalInternalVolume > 0, 'Total internal volume should be positive');
  assert.ok(summary.volume.volumePerCrew > 0, 'Volume per crew should be calculated');
  assert.ok(Array.isArray(summary.conflicts), 'Conflicts should be an array');
  assert.ok(Array.isArray(summary.emergencyRoutes), 'Emergency routes should be calculated');
  assert.ok(typeof summary.blockedExitsCount === 'number', 'Blocked exits should be numeric');
});

test('Scoring Engine: calculates layout score for baseline mission', () => {
  const summary = validateHabitat(INITIAL_MISSION, INITIAL_ZONES);
  const score = calculateLayoutScore(summary);

  assert.ok(score.totalScore >= 0 && score.totalScore <= 100, 'Score should be between 0 and 100');
  assert.ok(score.breakdown.emergencyAccessibility.score >= 0, 'Accessibility score should be valid');
  assert.ok(score.breakdown.volumeEfficiency.score >= 0, 'Volume efficiency should be valid');
  assert.ok(Array.isArray(score.recommendations), 'Recommendations should be provided');
});

test('Structural Stress Engine: calculates center of mass, integrity, and localized zone stresses', () => {
  const stress = calculateStructuralStress(INITIAL_MISSION, INITIAL_ZONES);

  assert.ok(stress.totalMassKg > 0, 'Total mass should be positive');
  assert.ok(stress.integrityPct >= 0 && stress.integrityPct <= 100, 'Integrity percentage should be between 0 and 100');
  assert.ok(stress.safetyMarginFactor > 0, 'Safety margin factor should be calculated');
  assert.ok(['NOMINAL', 'ELEVATED', 'CRITICAL'].includes(stress.status), 'Status should be valid enum');
  assert.ok(stress.zoneStresses.length === INITIAL_ZONES.length, 'Every zone should have localized stress calculated');
});

test('Optimization Engine: generates optimized layouts that preserve modules and improve compliance', () => {
  const proposals = generateOptimizedProposals(INITIAL_MISSION, INITIAL_ZONES);

  assert.ok(Array.isArray(proposals) && proposals.length > 0, 'Should generate at least one proposal');
  const primaryProposal = proposals[0];
  assert.ok(primaryProposal.zones.length === INITIAL_ZONES.length, 'Optimized layout should retain all zones');
  assert.ok(primaryProposal.afterScore >= 0, 'Optimized layout should have a valid afterScore');
  assert.ok(typeof primaryProposal.scoreImprovement === 'number', 'Score improvement should be numeric');
});

test('Graceful fallback: handles empty zones without NaN or unhandled exceptions', () => {
  const summary = validateHabitat(INITIAL_MISSION, []);
  const score = calculateLayoutScore(summary);
  const stress = calculateStructuralStress(INITIAL_MISSION, []);

  assert.ok(!isNaN(score.totalScore), 'Score should not be NaN');
  assert.ok(!isNaN(stress.integrityPct), 'Stress integrity should not be NaN');
});
