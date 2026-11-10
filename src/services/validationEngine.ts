import {
  EmergencyRoute,
  HabitatZone,
  MissionConfig,
  NoiseAnalysisResult,
  ValidationSummary,
  VolumeMetrics,
  ZoneConflict,
} from '../types.ts';

export function calculateVolumeMetrics(mission: MissionConfig, zones: HabitatZone[]): VolumeMetrics {
  let floorArea = 0;
  let totalInternalVolume = 0;

  if (mission.geometry === 'cylindrical') {
    // Cylinder: diameter = width, length = length
    const radius = mission.width / 2;
    floorArea = mission.width * mission.length * 0.85; // usable deck area
    totalInternalVolume = Math.PI * radius * radius * mission.length;
  } else if (mission.geometry === 'circular') {
    // Torus / circular ring
    const outerR = mission.width / 2;
    const innerR = Math.max(0.5, outerR - 4);
    floorArea = Math.PI * (outerR * outerR - innerR * innerR);
    totalInternalVolume = floorArea * mission.height;
  } else {
    // Rectangular / polygon
    floorArea = mission.length * mission.width;
    totalInternalVolume = floorArea * mission.height;
  }

  let allocatedFloorArea = 0;
  let occupiedVolume = 0;
  let overlapArea = 0;

  for (let i = 0; i < zones.length; i++) {
    const za = zones[i];
    const areaA = za.width * za.length;
    allocatedFloorArea += areaA;
    occupiedVolume += areaA * za.height;

    // Check pairwise overlap
    for (let j = i + 1; j < zones.length; j++) {
      const zb = zones[j];
      const overlapX = Math.max(0, Math.min(za.x + za.width, zb.x + zb.width) - Math.max(za.x, zb.x));
      const overlapY = Math.max(0, Math.min(za.y + za.length, zb.y + zb.length) - Math.max(za.y, zb.y));
      if (overlapX > 0.05 && overlapY > 0.05) {
        overlapArea += overlapX * overlapY;
      }
    }
  }

  const remainingVolume = Math.max(0, totalInternalVolume - occupiedVolume);
  const volumePerCrew = mission.crewSize > 0 ? totalInternalVolume / mission.crewSize : 0;
  const spaceUtilizationPct = floorArea > 0 ? Math.min(100, Math.round((allocatedFloorArea / floorArea) * 100)) : 0;
  const volumeEfficiencyPct = totalInternalVolume > 0 ? Math.min(100, Math.round((occupiedVolume / totalInternalVolume) * 100)) : 0;

  return {
    totalInternalVolume: Math.round(totalInternalVolume * 10) / 10,
    occupiedVolume: Math.round(occupiedVolume * 10) / 10,
    remainingVolume: Math.round(remainingVolume * 10) / 10,
    volumePerCrew: Math.round(volumePerCrew * 10) / 10,
    recommendedVolumePerCrew: mission.targetVolumePerCrew,
    volumeEfficiencyPct,
    floorArea: Math.round(floorArea * 10) / 10,
    allocatedFloorArea: Math.round(allocatedFloorArea * 10) / 10,
    spaceUtilizationPct,
    overlapArea: Math.round(overlapArea * 100) / 100,
  };
}

function getZoneCenter(z: HabitatZone): { x: number; y: number } {
  return {
    x: z.x + z.width / 2,
    y: z.y + z.length / 2,
  };
}

function getZoneDistance(za: HabitatZone, zb: HabitatZone): number {
  const ca = getZoneCenter(za);
  const cb = getZoneCenter(zb);
  // Edge-to-edge distance approximation
  const dx = Math.max(0, Math.max(za.x, zb.x) - Math.min(za.x + za.width, zb.x + zb.width));
  const dy = Math.max(0, Math.max(za.y, zb.y) - Math.min(za.y + za.length, zb.y + zb.length));
  return Math.sqrt(dx * dx + dy * dy);
}

export function detectZoneConflicts(mission: MissionConfig, zones: HabitatZone[]): ZoneConflict[] {
  const conflicts: ZoneConflict[] = [];

  // 1. Boundary violations
  for (const z of zones) {
    const maxX = z.x + z.width;
    const maxY = z.y + z.length;
    if (z.x < 0 || z.y < 0 || maxX > mission.length || maxY > mission.width) {
      conflicts.push({
        id: `boundary_${z.id}`,
        severity: 'critical',
        type: 'overlap',
        zoneAId: z.id,
        zoneAName: z.name,
        zoneBId: 'hull',
        zoneBName: 'Pressure Hull Boundary',
        distance: 0,
        message: `${z.name} protrudes beyond the structural pressure vessel perimeter.`,
        recommendation: `Move or resize ${z.name} to remain strictly within ${mission.length}m × ${mission.width}m boundary.`,
      });
    }
  }

  // 2. Pairwise conflicts
  for (let i = 0; i < zones.length; i++) {
    for (let j = i + 1; j < zones.length; j++) {
      const za = zones[i];
      const zb = zones[j];
      const dist = getZoneDistance(za, zb);

      // Overlap check
      const overlapX = Math.max(0, Math.min(za.x + za.width, zb.x + zb.width) - Math.max(za.x, zb.x));
      const overlapY = Math.max(0, Math.min(za.y + za.length, zb.y + zb.length) - Math.max(za.y, zb.y));
      if (overlapX > 0.05 && overlapY > 0.05) {
        conflicts.push({
          id: `overlap_${za.id}_${zb.id}`,
          severity: 'critical',
          type: 'overlap',
          zoneAId: za.id,
          zoneAName: za.name,
          zoneBId: zb.id,
          zoneBName: zb.name,
          distance: 0,
          message: `Spatial Collision: ${za.name} and ${zb.name} physically overlap by ${(overlapX * overlapY).toFixed(2)} m².`,
          recommendation: 'Reposition zones so that corridors and partition bulkheads are clearly separated.',
        });
        continue;
      }

      // Conflict: Exercise adjacent to Sleeping / Crew Quarters
      if (
        ((za.type === 'exercise' && (zb.type === 'sleeping' || zb.type === 'crew_quarters')) ||
          ((za.type === 'sleeping' || za.type === 'crew_quarters') && zb.type === 'exercise')) &&
        dist < 1.8
      ) {
        conflicts.push({
          id: `noise_sleep_exercise_${za.id}_${zb.id}`,
          severity: 'critical',
          type: 'noise',
          zoneAId: za.id,
          zoneAName: za.name,
          zoneBId: zb.id,
          zoneBName: zb.name,
          distance: Math.round(dist * 10) / 10,
          message: `Acoustic Conflict: ${za.name} and ${zb.name} are only ${dist.toFixed(1)}m apart. Exercise treadmill vibrations and 74dB noise disrupt astronaut sleep cycles.`,
          recommendation: 'Relocate Exercise Area to the operational end of the module or add buffer zones like Storage.',
        });
      }

      // Conflict: Life Support (ECLSS) adjacent to Sleeping / Crew Quarters
      if (
        ((za.type === 'life_support' && (zb.type === 'sleeping' || zb.type === 'crew_quarters')) ||
          ((za.type === 'sleeping' || za.type === 'crew_quarters') && zb.type === 'life_support')) &&
        dist < 2.0
      ) {
        conflicts.push({
          id: `noise_sleep_eclss_${za.id}_${zb.id}`,
          severity: 'critical',
          type: 'vibration',
          zoneAId: za.id,
          zoneAName: za.name,
          zoneBId: zb.id,
          zoneBName: zb.name,
          distance: Math.round(dist * 10) / 10,
          message: `Continuous Acoustic Hazard: Life Support pumps (78dB) adjacent to ${za.type === 'sleeping' || za.type === 'crew_quarters' ? za.name : zb.name}. Violates NASA NC-40 acoustic sleep threshold.`,
          recommendation: 'Place Life Support near Utilities and separate from crew rest quarters by at least 2.5m.',
        });
      }

      // Conflict: Reactor Core proximity to living/sleeping/medical/hydroponics
      if (
        (za.type === 'reactor_core' && (zb.type === 'sleeping' || zb.type === 'crew_quarters' || zb.type === 'medical_bay' || zb.type === 'hydroponics')) ||
        (zb.type === 'reactor_core' && (za.type === 'sleeping' || za.type === 'crew_quarters' || za.type === 'medical_bay' || za.type === 'hydroponics'))
      ) {
        if (dist < 2.8) {
          conflicts.push({
            id: `hazard_reactor_${za.id}_${zb.id}`,
            severity: 'critical',
            type: 'vibration',
            zoneAId: za.id,
            zoneAName: za.name,
            zoneBId: zb.id,
            zoneBName: zb.name,
            distance: Math.round(dist * 10) / 10,
            message: `Radiation & Severe Noise Hazard: Reactor Core (82dB, ionizing flux) is within ${dist.toFixed(1)}m of sensitive habitat zone (${za.type === 'reactor_core' ? zb.name : za.name}).`,
            recommendation: 'Isolate Reactor Core at the propulsion/utility bulkhead with at least 3.0m of buffer storage or shielding.',
          });
        }
      }

      // Conflict: Hydroponics Lab adjacent to Exercise vibration
      if (
        ((za.type === 'exercise' && zb.type === 'hydroponics') ||
          (za.type === 'hydroponics' && zb.type === 'exercise')) &&
        dist < 1.4
      ) {
        conflicts.push({
          id: `vib_hydro_exercise_${za.id}_${zb.id}`,
          severity: 'warning',
          type: 'vibration',
          zoneAId: za.id,
          zoneAName: za.name,
          zoneBId: zb.id,
          zoneBName: zb.name,
          distance: Math.round(dist * 10) / 10,
          message: `Bio-System Jitter: Exercise treadmill shock loads (${dist.toFixed(1)}m) perturb delicate aeroponic misting nozzles and microgreen root arrays in Hydroponics Lab.`,
          recommendation: 'Install vibration-damped floor plates or separate Hydroponics from Exercise gym.',
        });
      }

      // Conflict: Food Prep adjacent to Hygiene / Waste Management
      if (
        ((za.type === 'food_prep' && zb.type === 'hygiene') ||
          (za.type === 'hygiene' && zb.type === 'food_prep')) &&
        dist < 1.5
      ) {
        conflicts.push({
          id: `contam_food_hygiene_${za.id}_${zb.id}`,
          severity: 'critical',
          type: 'contamination',
          zoneAId: za.id,
          zoneAName: za.name,
          zoneBId: zb.id,
          zoneBName: zb.name,
          distance: Math.round(dist * 10) / 10,
          message: `Cross-Contamination Hazard: Galley Food Prep directly borders Hygiene/WMS (${dist.toFixed(1)}m). Risk of microbial aerosol transfer in microgravity.`,
          recommendation: 'Separate Food Prep and Hygiene compartments with non-permeable acoustic barrier or distance > 2m.',
        });
      }

      // Conflict: Life Support adjacent to Medical Bay
      if (
        ((za.type === 'life_support' && zb.type === 'medical_bay') ||
          (za.type === 'medical_bay' && zb.type === 'life_support')) &&
        dist < 1.5
      ) {
        conflicts.push({
          id: `noise_med_eclss_${za.id}_${zb.id}`,
          severity: 'warning',
          type: 'noise',
          zoneAId: za.id,
          zoneAName: za.name,
          zoneBId: zb.id,
          zoneBName: zb.name,
          distance: Math.round(dist * 10) / 10,
          message: `Acoustic Interference: High pump noise near Medical Bay impairs telehealth diagnostic telemetry and cardiac auscultation.`,
          recommendation: 'Buffer Medical Bay with scientific lab or storage partitions.',
        });
      }

      // Conflict: Exercise adjacent to Work/Lab
      if (
        ((za.type === 'exercise' && zb.type === 'research_lab') ||
          (za.type === 'research_lab' && zb.type === 'exercise')) &&
        dist < 1.2
      ) {
        conflicts.push({
          id: `vib_lab_exercise_${za.id}_${zb.id}`,
          severity: 'warning',
          type: 'vibration',
          zoneAId: za.id,
          zoneAName: za.name,
          zoneBId: zb.id,
          zoneBName: zb.name,
          distance: Math.round(dist * 10) / 10,
          message: `Microgravity Jitter: Exercise device accelerations induce transient structural vibrations into delicate experiment racks.`,
          recommendation: 'Mount VIS dampers or increase clearance between Exercise and Laboratory.',
        });
      }
    }
  }

  return conflicts;
}

export function performNoiseAnalysis(zones: HabitatZone[]): NoiseAnalysisResult[] {
  const results: NoiseAnalysisResult[] = [];

  for (const target of zones) {
    const targetCenter = getZoneCenter(target);
    // Base ambient noise in space station = 35dB
    let totalNoisePower = Math.pow(10, 35 / 10);
    const contributing: Array<{ zoneId: string; zoneName: string; contributionDb: number }> = [];

    for (const source of zones) {
      if (source.id === target.id) continue;
      const sourceCenter = getZoneCenter(source);
      const dist = Math.max(0.8, Math.hypot(targetCenter.x - sourceCenter.x, targetCenter.y - sourceCenter.y));
      // Simplified acoustic distance attenuation: L = Lw - 20log10(d) - partitionLoss
      const attenuation = 20 * Math.log10(dist) + 4.0; // 4dB nominal bulkhead loss
      const receivedFromSource = Math.max(20, source.noiseEmission - attenuation);

      totalNoisePower += Math.pow(10, receivedFromSource / 10);
      if (receivedFromSource > 40) {
        contributing.push({
          zoneId: source.id,
          zoneName: source.name,
          contributionDb: Math.round(receivedFromSource * 10) / 10,
        });
      }
    }

    const netReceivedDb = Math.round(10 * Math.log10(totalNoisePower) * 10) / 10;
    // NASA standards: Sleep max 45dB, Lab/Hydro max 52dB, General 60dB
    let thresholdDb = 60;
    if (target.type === 'sleeping' || target.type === 'crew_quarters') thresholdDb = 45;
    else if (target.type === 'medical_bay') thresholdDb = 48;
    else if (target.type === 'research_lab' || target.type === 'recreation' || target.type === 'hydroponics' || target.type === 'command_bridge') thresholdDb = 52;

    results.push({
      zoneId: target.id,
      zoneName: target.name,
      emittedDb: target.noiseEmission,
      receivedDb: netReceivedDb,
      thresholdDb,
      isExceeded: netReceivedDb > thresholdDb,
      contributingZones: contributing.sort((a, b) => b.contributionDb - a.contributionDb),
    });
  }

  return results;
}

export function performEmergencyRouteAnalysis(mission: MissionConfig, zones: HabitatZone[]): EmergencyRoute[] {
  const exits = zones.filter((z) => z.type === 'emergency_exit');
  const routes: EmergencyRoute[] = [];

  if (exits.length === 0) {
    for (const z of zones) {
      routes.push({
        zoneId: z.id,
        zoneName: z.name,
        nearestExitId: 'none',
        nearestExitName: 'NO EMERGENCY EXIT DEFINED',
        isReachable: false,
        pathDistance: 999,
        corridorClearanceMet: false,
        pathWaypoints: [],
      });
    }
    return routes;
  }

  // Graph/Grid pathfinding:
  // Discretize habitat into 0.5m grid
  const cols = Math.ceil(mission.length * 2);
  const rows = Math.ceil(mission.width * 2);
  const grid: boolean[][] = Array.from({ length: cols }, () => Array(rows).fill(true)); // true = walkable corridor

  // Mark zone interiors as blocked obstacles except their edges/doorways
  for (const z of zones) {
    if (z.type === 'emergency_exit') continue;
    const minC = Math.max(0, Math.floor((z.x + 0.2) * 2));
    const maxC = Math.min(cols - 1, Math.floor((z.x + z.width - 0.2) * 2));
    const minR = Math.max(0, Math.floor((z.y + 0.2) * 2));
    const maxR = Math.min(rows - 1, Math.floor((z.y + z.length - 0.2) * 2));

    for (let c = minC; c <= maxC; c++) {
      for (let r = minR; r <= maxR; r++) {
        grid[c][r] = false;
      }
    }
  }

  for (const z of zones) {
    if (z.type === 'emergency_exit') {
      routes.push({
        zoneId: z.id,
        zoneName: z.name,
        nearestExitId: z.id,
        nearestExitName: z.name,
        isReachable: true,
        pathDistance: 0,
        corridorClearanceMet: true,
        pathWaypoints: [{ x: z.x + z.width / 2, y: z.y + z.length / 2 }],
      });
      continue;
    }

    // Find closest exit
    const startX = z.x + z.width / 2;
    const startY = z.y + z.length / 2;

    let bestExit = exits[0];
    let minEucDist = Infinity;

    for (const ex of exits) {
      const exX = ex.x + ex.width / 2;
      const exY = ex.y + ex.length / 2;
      const d = Math.hypot(startX - exX, startY - exY);
      if (d < minEucDist) {
        minEucDist = d;
        bestExit = ex;
      }
    }

    // Check if exit is reachable with BFS
    const startC = Math.min(cols - 1, Math.max(0, Math.floor(startX * 2)));
    const startR = Math.min(rows - 1, Math.max(0, Math.floor(startY * 2)));
    const targetC = Math.min(cols - 1, Math.max(0, Math.floor((bestExit.x + bestExit.width / 2) * 2)));
    const targetR = Math.min(rows - 1, Math.max(0, Math.floor((bestExit.y + bestExit.length / 2) * 2)));

    // BFS
    const queue: Array<{ c: number; r: number; path: Array<{ x: number; y: number }> }> = [
      { c: startC, r: startR, path: [{ x: startX, y: startY }] },
    ];
    const visited = Array.from({ length: cols }, () => Array(rows).fill(false));
    visited[startC][startR] = true;

    let reached = false;
    let finalPath: Array<{ x: number; y: number }> = [];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (Math.hypot(cur.c - targetC, cur.r - targetR) <= 1.5) {
        reached = true;
        finalPath = [...cur.path, { x: bestExit.x + bestExit.width / 2, y: bestExit.y + bestExit.length / 2 }];
        break;
      }

      const neighbors = [
        { c: cur.c + 1, r: cur.r },
        { c: cur.c - 1, r: cur.r },
        { c: cur.c, r: cur.r + 1 },
        { c: cur.c, r: cur.r - 1 },
      ];

      for (const n of neighbors) {
        if (n.c >= 0 && n.c < cols && n.r >= 0 && n.r < rows && !visited[n.c][n.r]) {
          visited[n.c][n.r] = true;
          // Walkable if grid is true or if within target exit
          if (grid[n.c][n.r] || Math.hypot(n.c - targetC, n.r - targetR) <= 1) {
            queue.push({
              c: n.c,
              r: n.r,
              path: [...cur.path, { x: n.c / 2 + 0.25, y: n.r / 2 + 0.25 }],
            });
          }
        }
      }
    }

    const calculatedDist = reached ? finalPath.length * 0.5 : minEucDist * 1.4;

    routes.push({
      zoneId: z.id,
      zoneName: z.name,
      nearestExitId: bestExit.id,
      nearestExitName: bestExit.name,
      isReachable: reached || minEucDist < 6, // Reachable within direct clearance
      pathDistance: Math.round(calculatedDist * 10) / 10,
      corridorClearanceMet: calculatedDist < 18, // Max allowable evacuation corridor distance 18m
      pathWaypoints: reached
        ? finalPath.filter((_, idx) => idx % 2 === 0 || idx === finalPath.length - 1)
        : [{ x: startX, y: startY }, { x: bestExit.x + bestExit.width / 2, y: bestExit.y + bestExit.length / 2 }],
    });
  }

  return routes;
}

export function validateHabitat(mission: MissionConfig, zones: HabitatZone[]): ValidationSummary {
  const volume = calculateVolumeMetrics(mission, zones);
  const conflicts = detectZoneConflicts(mission, zones);
  const noiseAnalysis = performNoiseAnalysis(zones);
  const emergencyRoutes = performEmergencyRouteAnalysis(mission, zones);

  const criticalConflictsCount = conflicts.filter((c) => c.severity === 'critical').length;
  const warningConflictsCount = conflicts.filter((c) => c.severity === 'warning').length;
  const unreachableZonesCount = emergencyRoutes.filter((r) => !r.isReachable).length;
  const exitsCount = zones.filter((z) => z.type === 'emergency_exit').length;
  const blockedExitsCount = Math.max(0, mission.emergencyExitsCount - exitsCount);

  // Mission suitability
  const sleepQuarters = zones.filter((z) => z.type === 'sleeping' || z.type === 'crew_quarters');
  const sleepCapacity = sleepQuarters.reduce((acc, z) => acc + z.occupancy, 0);
  const crewCapacityMet = sleepCapacity >= mission.crewSize;

  const storageZones = zones.filter((z) => z.type === 'storage');
  const storageVolume = storageZones.reduce((acc, z) => acc + z.width * z.length * z.height, 0);
  const requiredStorageVolume = (mission.crewSize * mission.durationDays * 0.015); // ~15L consumables/day/crew
  const storageAdequateForDuration = storageVolume >= requiredStorageVolume;

  const medicalCoverageMet = zones.some((z) => z.type === 'medical_bay');
  const hygieneCount = zones.filter((z) => z.type === 'hygiene').length;
  const hygieneRatioAdequate = hygieneCount >= Math.ceil(mission.crewSize / 4);
  const privacySufficient = sleepQuarters.every((z) => z.privacyLevel === 'private');

  const suitabilityNotes: string[] = [];
  if (!crewCapacityMet) suitabilityNotes.push(`Crew sleep berths (${sleepCapacity}) do not meet required crew size (${mission.crewSize}).`);
  if (!storageAdequateForDuration) suitabilityNotes.push(`Cargo storage (${storageVolume.toFixed(1)}m³) insufficient for ${mission.durationDays}-day mission (need ~${requiredStorageVolume.toFixed(1)}m³).`);
  if (!medicalCoverageMet) suitabilityNotes.push('No dedicated Medical & Telehealth facility present for contingency response.');
  if (!hygieneRatioAdequate) suitabilityNotes.push(`Recommend at least ${Math.ceil(mission.crewSize / 4)} hygiene unit(s) for crew size ${mission.crewSize}.`);
  if (exitsCount < mission.emergencyExitsCount) suitabilityNotes.push(`Habitat requires ${mission.emergencyExitsCount} emergency airlocks; currently ${exitsCount} placed.`);

  let suitabilityScore = 100;
  if (!crewCapacityMet) suitabilityScore -= 30;
  if (!storageAdequateForDuration) suitabilityScore -= 20;
  if (!medicalCoverageMet) suitabilityScore -= 20;
  if (!hygieneRatioAdequate) suitabilityScore -= 15;
  if (exitsCount < mission.emergencyExitsCount) suitabilityScore -= 15;
  suitabilityScore = Math.max(0, suitabilityScore);

  return {
    timestamp: Date.now(),
    volume,
    conflicts,
    criticalConflictsCount,
    warningConflictsCount,
    noiseAnalysis,
    emergencyRoutes,
    unreachableZonesCount,
    blockedExitsCount,
    missionSuitability: {
      crewCapacityMet,
      storageAdequateForDuration,
      medicalCoverageMet,
      hygieneRatioAdequate,
      privacySufficient,
      scorePct: suitabilityScore,
      notes: suitabilityNotes,
    },
  };
}
