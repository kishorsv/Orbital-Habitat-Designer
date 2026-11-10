import { HabitatZone, MissionConfig } from '../types.ts';

export interface ZoneStressDetail {
  zoneId: string;
  zoneName: string;
  category: string;
  massKg: number;
  localStressMpa: number;
  stressFactor: number; // 0 to 1
  isCritical: boolean;
  notes: string;
}

export interface StructuralStressReport {
  integrityPct: number; // 0 - 100% (Higher is safer)
  stressLevelPct: number; // 0 - 100% (Direct inverse of integrity)
  peakStressMpa: number; // Localized peak stress in Megapascals
  nominalMaxMpa: number; // Maximum allowable yield stress (e.g. 75 MPa for aerospace Al-Li / Carbon composite)
  safetyMarginFactor: number; // e.g. 1.45 (NASA standard minimum is 1.40 for crewed pressure vessels)
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  statusColor: string; // #35D69A, #FFAA42, or #FF465F
  
  // Center of Mass (CoM) Metrics
  totalMassKg: number;
  centerOfMass: { x: number; y: number };
  idealCenter: { x: number; y: number };
  comOffsetM: number; // Distance in meters from ideal longitudinal axis
  comOffsetToleranceM: number;
  massBalanceScore: number; // 0 - 100%

  // Structural breakdown factors
  hoopStressScore: number; // 0 - 100%
  vibrationFatigueScore: number; // 0 - 100%
  bulkheadShearScore: number; // 0 - 100%
  loadDistributionVariance: number; // Measure of Fore/Mid/Aft imbalance

  // Per-zone stress breakdown
  zoneStresses: ZoneStressDetail[];
  highestStressZoneName: string;
}

/**
 * Approximate equipment & infrastructure mass densities per zone category (kg / m2 floor area)
 */
const MASS_DENSITIES: Record<string, number> = {
  utility: 310,     // Heavy ECLSS pumps, CO2 scrubbers, water recycling compressors
  exercise: 260,    // ARED resistive system, treadmill chassis, vibration isolation mounts
  operations: 240,  // Avionics racks, cargo stowage, batteries, logistics pallets
  safety: 200,      // EVA airlock pressure shell, bulkheads, medical trauma equipment
  science: 190,     // ISPR standard racks, centrifuge, microplate stations
  hygiene: 170,     // Waste management system, water recovery loop
  crew: 110,        // Circadian bunks, wardroom table, personal stowage
};

export function calculateStructuralStress(
  mission: MissionConfig,
  zones: HabitatZone[]
): StructuralStressReport {
  const nominalMaxMpa = 75.0; // Aerospace Al-Li 2195 / Titanium grade 5 hull limit
  const idealCenter = {
    x: mission.length / 2,
    y: mission.width / 2,
  };
  const comOffsetToleranceM = 0.65; // Max allowable deviation for attitude control

  let totalMassKg = 2400; // Base hull structural frame & skin tare mass (kg)
  let sumMassX = 2400 * idealCenter.x;
  let sumMassY = 2400 * idealCenter.y;

  const zoneDetails: ZoneStressDetail[] = [];

  // Longitudinal segment masses: Fore (0 to 1/3), Mid (1/3 to 2/3), Aft (2/3 to 1)
  let foreMass = 800;
  let midMass = 800;
  let aftMass = 800;

  for (const z of zones) {
    const area = Math.max(0.2, z.width * z.length);
    const density = MASS_DENSITIES[z.category] || 150;
    const zoneMass = Math.round(area * density);

    totalMassKg += zoneMass;
    const cx = z.x + z.width / 2;
    const cy = z.y + z.length / 2;

    sumMassX += zoneMass * cx;
    sumMassY += zoneMass * cy;

    // Segment mass distribution
    const relativeX = cx / Math.max(1, mission.length);
    if (relativeX < 0.33) foreMass += zoneMass;
    else if (relativeX < 0.67) midMass += zoneMass;
    else aftMass += zoneMass;

    // Localized stress calculation
    // Factors: heavy machinery vibration, proximity to boundary, overlap
    let localMpa = 14.0 + (zoneMass / 1000) * 8.5;

    // Machinery vibration multiplier (e.g. ECLSS or treadmill)
    if (z.noiseEmission >= 70) {
      localMpa += 16.5; // High vibrational resonance stress on mounts
    } else if (z.noiseEmission >= 55) {
      localMpa += 7.0;
    }

    // Boundary proximity or overhang stress
    const maxX = z.x + z.width;
    const maxY = z.y + z.length;
    if (z.x < 0 || z.y < 0 || maxX > mission.length || maxY > mission.width) {
      localMpa += 28.0; // Severe hull breach / boundary clipping stress
    }

    // Check overlap with other zones
    for (const other of zones) {
      if (other.id === z.id) continue;
      const ox = Math.max(0, Math.min(maxX, other.x + other.width) - Math.max(z.x, other.x));
      const oy = Math.max(0, Math.min(maxY, other.y + other.length) - Math.max(z.y, other.y));
      if (ox > 0.05 && oy > 0.05) {
        localMpa += 19.0; // Double deck load concentration
      }
    }

    const stressFactor = Math.min(1.0, Math.max(0.1, localMpa / nominalMaxMpa));
    const isCritical = localMpa > 55.0;

    let notes = 'Nominal localized deck load';
    if (localMpa > 55) {
      notes = 'Critical load concentration on bulkhead stringers';
    } else if (localMpa > 38) {
      notes = 'Elevated structural strain / acoustic resonance';
    }

    zoneDetails.push({
      zoneId: z.id,
      zoneName: z.name,
      category: z.category,
      massKg: zoneMass,
      localStressMpa: Math.round(localMpa * 10) / 10,
      stressFactor: Math.round(stressFactor * 100) / 100,
      isCritical,
      notes,
    });
  }

  // Calculate actual Center of Mass
  const centerOfMass = {
    x: Math.round((sumMassX / totalMassKg) * 100) / 100,
    y: Math.round((sumMassY / totalMassKg) * 100) / 100,
  };

  const dx = centerOfMass.x - idealCenter.x;
  const dy = centerOfMass.y - idealCenter.y;
  const comOffsetM = Math.round(Math.sqrt(dx * dx + dy * dy) * 100) / 100;

  // Mass Balance Score (100% when comOffset is 0, drops toward 0 as offset exceeds 2m)
  const massBalanceScore = Math.max(0, Math.min(100, Math.round(100 - (comOffsetM / 1.8) * 100)));

  // Load Distribution Variance (Standard deviation across Fore, Mid, Aft)
  const avgSegmentMass = (foreMass + midMass + aftMass) / 3;
  const variance = Math.sqrt(
    ((foreMass - avgSegmentMass) ** 2 +
      (midMass - avgSegmentMass) ** 2 +
      (aftMass - avgSegmentMass) ** 2) /
      3
  );
  const loadDistributionVariance = Math.round((variance / avgSegmentMass) * 100);

  // Peak stress
  let peakStressMpa = 18.0;
  let highestStressZoneName = 'Baseline Hull Structure';
  for (const detail of zoneDetails) {
    if (detail.localStressMpa > peakStressMpa) {
      peakStressMpa = detail.localStressMpa;
      highestStressZoneName = detail.zoneName;
    }
  }

  // Safety Margin Factor = (Nominal Yield Limit) / (Peak Working Stress)
  const safetyMarginFactor = Math.round((nominalMaxMpa / Math.max(12, peakStressMpa)) * 100) / 100;

  // Hoop stress score: based on whether peak stress is well below 75 MPa
  const hoopStressScore = Math.max(
    10,
    Math.min(100, Math.round(100 - (peakStressMpa / nominalMaxMpa) * 65))
  );

  // Vibration fatigue score: based on noisy machinery and separation
  const highNoiseZones = zones.filter((z) => z.noiseEmission >= 65);
  const vibrationFatigueScore = Math.max(
    20,
    Math.min(100, 100 - highNoiseZones.length * 14)
  );

  // Bulkhead shear score: penalized by large CoM offsets and longitudinal imbalances
  const bulkheadShearScore = Math.max(
    15,
    Math.min(100, Math.round(100 - (comOffsetM / comOffsetToleranceM) * 35 - (loadDistributionVariance > 30 ? 15 : 0)))
  );

  // Composite Structural Integrity Score (0 - 100%)
  // Weighted: 35% Hoop Stress, 35% Mass Balance, 15% Bulkhead Shear, 15% Vibration
  const compositeScore = Math.round(
    hoopStressScore * 0.35 +
      massBalanceScore * 0.35 +
      bulkheadShearScore * 0.15 +
      vibrationFatigueScore * 0.15
  );

  const integrityPct = Math.max(10, Math.min(100, compositeScore));
  const stressLevelPct = 100 - integrityPct;

  let status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL' = 'NOMINAL';
  let statusColor = '#35D69A'; // Success green

  if (integrityPct < 55 || peakStressMpa > 58.0 || comOffsetM > 1.2) {
    status = 'CRITICAL';
    statusColor = '#FF465F'; // Critical red
  } else if (integrityPct < 78 || peakStressMpa > 38.0 || comOffsetM > 0.6) {
    status = 'ELEVATED';
    statusColor = '#FFAA42'; // Warning orange
  }

  return {
    integrityPct,
    stressLevelPct,
    peakStressMpa: Math.round(peakStressMpa * 10) / 10,
    nominalMaxMpa,
    safetyMarginFactor,
    status,
    statusColor,
    totalMassKg: Math.round(totalMassKg),
    centerOfMass,
    idealCenter,
    comOffsetM,
    comOffsetToleranceM,
    massBalanceScore,
    hoopStressScore,
    vibrationFatigueScore,
    bulkheadShearScore,
    loadDistributionVariance,
    zoneStresses: zoneDetails,
    highestStressZoneName,
  };
}
