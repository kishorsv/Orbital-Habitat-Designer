export type HabitatGeometryType = 'cylindrical' | 'rectangular' | 'circular' | 'polygon';

export type MissionType = 'LEO_STATION' | 'LUNAR_GATEWAY' | 'MARS_TRANSIT' | 'DEEP_SPACE_OUTPOST';

export interface MissionConfig {
  id: string;
  name: string;
  crewSize: number;
  durationDays: number;
  missionType: MissionType;
  geometry: HabitatGeometryType;
  length: number; // meters
  width: number; // meters (or diameter for circular/cylindrical)
  height: number; // meters
  emergencyExitsCount: number;
  targetVolumePerCrew: number; // m3 recommended
}

export type ZoneCategory = 'crew' | 'science' | 'operations' | 'hygiene' | 'safety' | 'utility';

export type ZoneType =
  | 'sleeping'
  | 'exercise'
  | 'hygiene'
  | 'food_prep'
  | 'dining'
  | 'research_lab'
  | 'medical_bay'
  | 'storage'
  | 'recreation'
  | 'emergency_exit'
  | 'life_support'
  | 'utility'
  | 'hydroponics'
  | 'reactor_core'
  | 'crew_quarters'
  | 'command_bridge';

export interface HabitatZone {
  id: string;
  name: string;
  type: ZoneType;
  category: ZoneCategory;
  x: number; // meters
  y: number; // meters
  width: number; // meters
  length: number; // meters
  height: number; // meters
  rotation: number; // 0, 90, 180, 270
  noiseEmission: number; // in dB (e.g., 30dB to 80dB)
  noiseSensitivity: number; // 1 (insensitive) to 5 (extremely sensitive)
  privacyLevel: 'public' | 'semi-private' | 'private';
  occupancy: number; // max astronaut capacity
  color: string;
  icon: string;
  notes?: string;
}

export interface ZoneConflict {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  type: 'noise' | 'contamination' | 'vibration' | 'privacy' | 'corridor_block' | 'overlap';
  zoneAId: string;
  zoneAName: string;
  zoneBId: string;
  zoneBName: string;
  distance: number; // meters
  message: string;
  recommendation: string;
}

export interface NoiseAnalysisResult {
  zoneId: string;
  zoneName: string;
  emittedDb: number;
  receivedDb: number;
  thresholdDb: number;
  isExceeded: boolean;
  contributingZones: Array<{ zoneId: string; zoneName: string; contributionDb: number }>;
}

export interface EmergencyRoute {
  zoneId: string;
  zoneName: string;
  nearestExitId: string;
  nearestExitName: string;
  isReachable: boolean;
  pathDistance: number; // meters
  corridorClearanceMet: boolean;
  pathWaypoints: Array<{ x: number; y: number }>;
}

export interface VolumeMetrics {
  totalInternalVolume: number; // m3
  occupiedVolume: number; // m3
  remainingVolume: number; // m3
  volumePerCrew: number; // m3/astronaut
  recommendedVolumePerCrew: number; // m3
  volumeEfficiencyPct: number;
  floorArea: number; // m2
  allocatedFloorArea: number; // m2
  spaceUtilizationPct: number;
  overlapArea: number; // m2
}

export interface ValidationSummary {
  timestamp: number;
  volume: VolumeMetrics;
  conflicts: ZoneConflict[];
  criticalConflictsCount: number;
  warningConflictsCount: number;
  noiseAnalysis: NoiseAnalysisResult[];
  emergencyRoutes: EmergencyRoute[];
  unreachableZonesCount: number;
  blockedExitsCount: number;
  missionSuitability: {
    crewCapacityMet: boolean;
    storageAdequateForDuration: boolean;
    medicalCoverageMet: boolean;
    hygieneRatioAdequate: boolean;
    privacySufficient: boolean;
    scorePct: number;
    notes: string[];
  };
}

export interface ScoreCategoryBreakdown {
  score: number; // 0 - 100
  weight: number; // 0 - 1
  weightedScore: number;
  status: 'optimal' | 'acceptable' | 'warning' | 'critical';
  details: string;
}

export interface LayoutScore {
  totalScore: number; // 0 - 100
  breakdown: {
    volumeEfficiency: ScoreCategoryBreakdown;
    zoneCompatibility: ScoreCategoryBreakdown;
    noiseManagement: ScoreCategoryBreakdown;
    emergencyAccessibility: ScoreCategoryBreakdown;
    spaceUtilization: ScoreCategoryBreakdown;
    missionSuitability: ScoreCategoryBreakdown;
  };
  positives: string[];
  warnings: string[];
  criticalFailures: string[];
  recommendations: string[];
}

export interface OptimizedLayoutProposal {
  id: string;
  name: string;
  rationale: string;
  beforeScore: number;
  afterScore: number;
  scoreImprovement: number;
  zones: HabitatZone[];
  resolvedConflicts: string[];
  remainingWarnings: string[];
}

export interface SavedHabitatDesign {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  mission: MissionConfig;
  zones: HabitatZone[];
  score: LayoutScore;
  thumbnail?: string;
  version: number;
}
