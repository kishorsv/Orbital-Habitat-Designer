import { LayoutScore, ScoreCategoryBreakdown, ValidationSummary } from '../types.ts';

export function calculateLayoutScore(summary: ValidationSummary): LayoutScore {
  const { volume, conflicts, criticalConflictsCount, noiseAnalysis, emergencyRoutes, unreachableZonesCount, missionSuitability } = summary;

  // 1. Volume Efficiency (Weight: 20%)
  // Ideal: volumePerCrew >= recommended, occupiedVolume / total <= 0.85
  let volumeScore = 100;
  if (volume.volumePerCrew < volume.recommendedVolumePerCrew) {
    const ratio = volume.volumePerCrew / volume.recommendedVolumePerCrew;
    volumeScore = Math.max(20, Math.round(ratio * 100));
  }
  if (volume.volumeEfficiencyPct > 85) {
    // Overcrowded habitat
    volumeScore -= (volume.volumeEfficiencyPct - 85) * 2;
  }
  volumeScore = Math.max(10, Math.min(100, volumeScore));

  const volumeBreakdown: ScoreCategoryBreakdown = {
    score: volumeScore,
    weight: 0.2,
    weightedScore: Math.round(volumeScore * 0.2 * 10) / 10,
    status: volumeScore >= 80 ? 'optimal' : volumeScore >= 60 ? 'acceptable' : 'warning',
    details: `${volume.volumePerCrew.toFixed(1)} m³/crew (NASA standard: ${volume.recommendedVolumePerCrew} m³). Volume utilization: ${volume.volumeEfficiencyPct}%.`,
  };

  // 2. Zone Compatibility (Weight: 20%)
  // Deduct 25 pts per critical conflict, 10 per warning
  let compatScore = 100;
  for (const c of conflicts) {
    if (c.severity === 'critical') compatScore -= 25;
    else if (c.severity === 'warning') compatScore -= 10;
  }
  compatScore = Math.max(0, Math.min(100, compatScore));

  const compatBreakdown: ScoreCategoryBreakdown = {
    score: compatScore,
    weight: 0.2,
    weightedScore: Math.round(compatScore * 0.2 * 10) / 10,
    status: compatScore >= 85 ? 'optimal' : compatScore >= 50 ? 'warning' : 'critical',
    details: `${conflicts.length} boundary or pairwise conflicts detected (${criticalConflictsCount} critical).`,
  };

  // 3. Noise Management (Weight: 15%)
  // Check how many zones exceed threshold
  const exceededCount = noiseAnalysis.filter((n) => n.isExceeded).length;
  let noiseScore = Math.max(20, 100 - exceededCount * 18);
  noiseScore = Math.max(0, Math.min(100, noiseScore));

  const noiseBreakdown: ScoreCategoryBreakdown = {
    score: noiseScore,
    weight: 0.15,
    weightedScore: Math.round(noiseScore * 0.15 * 10) / 10,
    status: noiseScore >= 80 ? 'optimal' : noiseScore >= 50 ? 'warning' : 'critical',
    details: `${exceededCount} zone(s) exceed acoustic comfort limits (NC-40 sleep / NC-50 work standard).`,
  };

  // 4. Emergency Accessibility (Weight: 25%)
  // Safety critical!
  let emergencyScore = 100;
  if (emergencyRoutes.length === 0 || unreachableZonesCount > 0) {
    emergencyScore -= unreachableZonesCount * 30;
  }
  const longRoutesCount = emergencyRoutes.filter((r) => r.pathDistance > 14).length;
  emergencyScore -= longRoutesCount * 10;
  if (summary.blockedExitsCount > 0) {
    emergencyScore -= summary.blockedExitsCount * 25;
  }
  emergencyScore = Math.max(0, Math.min(100, emergencyScore));

  const emergencyBreakdown: ScoreCategoryBreakdown = {
    score: emergencyScore,
    weight: 0.25,
    weightedScore: Math.round(emergencyScore * 0.25 * 10) / 10,
    status: emergencyScore >= 85 ? 'optimal' : emergencyScore >= 50 ? 'warning' : 'critical',
    details: `${emergencyRoutes.length - unreachableZonesCount}/${emergencyRoutes.length} zones have rapid egress pathing (< 14m to airlock).`,
  };

  // 5. Space Utilization (Weight: 10%)
  // Check overlap & efficiency
  let utilScore = 100;
  if (volume.overlapArea > 0) {
    utilScore -= Math.min(60, volume.overlapArea * 25);
  }
  if (volume.spaceUtilizationPct < 40) {
    utilScore -= (40 - volume.spaceUtilizationPct);
  } else if (volume.spaceUtilizationPct > 80) {
    utilScore -= (volume.spaceUtilizationPct - 80) * 1.5;
  }
  utilScore = Math.max(10, Math.min(100, Math.round(utilScore)));

  const utilBreakdown: ScoreCategoryBreakdown = {
    score: utilScore,
    weight: 0.1,
    weightedScore: Math.round(utilScore * 0.1 * 10) / 10,
    status: utilScore >= 80 ? 'optimal' : utilScore >= 50 ? 'warning' : 'critical',
    details: `${volume.spaceUtilizationPct}% floor area allocated with ${volume.overlapArea.toFixed(2)} m² geometric overlap.`,
  };

  // 6. Mission Suitability (Weight: 10%)
  const suitScore = missionSuitability.scorePct;
  const suitBreakdown: ScoreCategoryBreakdown = {
    score: suitScore,
    weight: 0.1,
    weightedScore: Math.round(suitScore * 0.1 * 10) / 10,
    status: suitScore >= 80 ? 'optimal' : suitScore >= 50 ? 'warning' : 'critical',
    details: missionSuitability.notes.length === 0 ? 'Fully aligns with crew payload & mission duration requirements.' : `${missionSuitability.notes.length} suitability gap(s) identified.`,
  };

  // Total
  const totalScore = Math.round(
    volumeBreakdown.weightedScore +
    compatBreakdown.weightedScore +
    noiseBreakdown.weightedScore +
    emergencyBreakdown.weightedScore +
    utilBreakdown.weightedScore +
    suitBreakdown.weightedScore
  );

  // Positives & recommendations
  const positives: string[] = [];
  const warnings: string[] = [];
  const criticalFailures: string[] = [];
  const recommendations: string[] = [];

  if (volume.volumePerCrew >= volume.recommendedVolumePerCrew) {
    positives.push(`Net habitable volume (${volume.volumePerCrew.toFixed(1)} m³/crew) exceeds NASA-STD-3001 baseline.`);
  }
  if (emergencyScore >= 90) {
    positives.push('Excellent emergency egress connectivity across all habitable pressure compartments.');
  }
  if (compatScore >= 90) {
    positives.push('Clean zoning separation: high-vibration systems isolated from crew sleep modules.');
  }
  if (exceededCount === 0) {
    positives.push('Acoustic environment is fully compliant with NC-40/NC-50 astronaut rest standards.');
  }

  // Criticals
  if (criticalConflictsCount > 0) {
    for (const c of conflicts.filter((c) => c.severity === 'critical')) {
      criticalFailures.push(c.message);
      recommendations.push(c.recommendation);
    }
  }
  if (unreachableZonesCount > 0) {
    criticalFailures.push(`Trapped compartments: ${unreachableZonesCount} zone(s) lack a passable emergency route to an airlock hatch!`);
    recommendations.push('Establish a continuous corridor of at least 0.8m width connecting all modules to an emergency airlock.');
  }

  // Warnings
  for (const c of conflicts.filter((c) => c.severity === 'warning')) {
    warnings.push(c.message);
  }
  for (const n of noiseAnalysis.filter((n) => n.isExceeded)) {
    warnings.push(`Excessive noise in ${n.zoneName} (${n.receivedDb} dB vs ${n.thresholdDb} dB limit).`);
  }
  for (const note of missionSuitability.notes) {
    warnings.push(note);
  }

  if (recommendations.length === 0) {
    if (warnings.length > 0) {
      recommendations.push('Buffer noisy equipment with storage lockers or logistics cargo racks.');
      recommendations.push('Verify clear pathway widths (>0.8m) between central dining and science workstations.');
    } else {
      recommendations.push('Habitat configuration is flight-ready. Export engineering report or run AI stress simulation.');
    }
  }

  return {
    totalScore: Math.max(0, Math.min(100, totalScore)),
    breakdown: {
      volumeEfficiency: volumeBreakdown,
      zoneCompatibility: compatBreakdown,
      noiseManagement: noiseBreakdown,
      emergencyAccessibility: emergencyBreakdown,
      spaceUtilization: utilBreakdown,
      missionSuitability: suitBreakdown,
    },
    positives,
    warnings,
    criticalFailures,
    recommendations,
  };
}
