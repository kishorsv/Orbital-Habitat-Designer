import { INITIAL_MISSION, INITIAL_ZONES, MISSION_PRESETS } from './constants';
import { calculateLayoutScore } from './services/scoringEngine';
import { validateHabitat } from './services/validationEngine';
import { HabitatZone, LayoutScore, MissionConfig, SavedHabitatDesign, ValidationSummary } from './types';

export type AppViewTab =
  | 'landing'
  | 'dashboard'
  | 'config'
  | 'editor2d'
  | 'simulator3d'
  | 'validation'
  | 'optimizer'
  | 'comparison'
  | 'reports'
  | 'settings';

export interface AppState {
  currentTab: AppViewTab;
  mission: MissionConfig;
  zones: HabitatZone[];
  selectedZoneId: string | null;
  validationSummary: ValidationSummary;
  layoutScore: LayoutScore;
  history: Array<{ zones: HabitatZone[]; mission: MissionConfig }>;
  historyIndex: number;
  savedDesigns: SavedHabitatDesign[];
  gridSnap: number; // in meters (e.g. 0.5)
  showEvacuationOverlay: boolean;
  showNoiseOverlay: boolean;
  showDimensionsOverlay: boolean;
  user: {
    name: string;
    role: string;
    callsign: string;
    agency: string;
  };
}

class StateManager {
  private state: AppState;
  private listeners: Set<() => void> = new Set();

  constructor() {
    const initialMission = { ...INITIAL_MISSION };
    const initialZones = JSON.parse(JSON.stringify(INITIAL_ZONES));
    const summary = validateHabitat(initialMission, initialZones);
    const score = calculateLayoutScore(summary);

    this.state = {
      currentTab: 'dashboard',
      mission: initialMission,
      zones: initialZones,
      selectedZoneId: null,
      validationSummary: summary,
      layoutScore: score,
      history: [{ zones: initialZones, mission: initialMission }],
      historyIndex: 0,
      savedDesigns: [
        {
          id: 'saved_ares_mars',
          name: 'Ares V Mars Hab (Baseline)',
          description: '6-Crew deep space multi-deck transit configuration.',
          createdAt: new Date(Date.now() - 86400000 * 2).toLocaleDateString(),
          updatedAt: new Date(Date.now() - 86400000 * 2).toLocaleDateString(),
          mission: initialMission,
          zones: initialZones,
          score,
          version: 1,
        },
        {
          id: 'saved_gateway',
          name: 'Artemis Gateway HALO Outpost',
          description: '4-Crew lunar orbit science and logistics habitat.',
          createdAt: new Date(Date.now() - 86400000 * 5).toLocaleDateString(),
          updatedAt: new Date(Date.now() - 86400000 * 5).toLocaleDateString(),
          mission: MISSION_PRESETS[1],
          zones: JSON.parse(JSON.stringify(INITIAL_ZONES.slice(0, 8))),
          score: calculateLayoutScore(validateHabitat(MISSION_PRESETS[1], INITIAL_ZONES.slice(0, 8))),
          version: 1,
        },
      ],
      gridSnap: 0.5,
      showEvacuationOverlay: true,
      showNoiseOverlay: true,
      showDimensionsOverlay: true,
      user: {
        name: 'Alex Carter',
        role: 'Lead Flight Architect',
        callsign: 'ORBIT-02',
        agency: 'NASA / Artemis Directorate',
      },
    };
  }

  public getState(): AppState {
    return this.state;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (e) {
        console.error('Error in state listener:', e);
      }
    }
  }

  private recompute() {
    this.state.validationSummary = validateHabitat(this.state.mission, this.state.zones);
    this.state.layoutScore = calculateLayoutScore(this.state.validationSummary);
  }

  public setTab(tab: AppViewTab) {
    this.state.currentTab = tab;
    this.notify();
  }

  public updateMission(missionUpdates: Partial<MissionConfig>) {
    this.state.mission = { ...this.state.mission, ...missionUpdates };
    this.recompute();
    this.pushHistory();
    this.notify();
  }

  public setZones(zones: HabitatZone[], pushHistory: boolean = true) {
    this.state.zones = zones;
    this.recompute();
    if (pushHistory) {
      this.pushHistory();
    }
    this.notify();
  }

  public addZone(zone: HabitatZone) {
    this.state.zones = [...this.state.zones, zone];
    this.state.selectedZoneId = zone.id;
    this.recompute();
    this.pushHistory();
    this.notify();
  }

  public updateZone(zoneId: string, updates: Partial<HabitatZone>) {
    this.state.zones = this.state.zones.map((z) => (z.id === zoneId ? { ...z, ...updates } : z));
    this.recompute();
    this.pushHistory();
    this.notify();
  }

  public deleteZone(zoneId: string) {
    this.state.zones = this.state.zones.filter((z) => z.id !== zoneId);
    if (this.state.selectedZoneId === zoneId) {
      this.state.selectedZoneId = null;
    }
    this.recompute();
    this.pushHistory();
    this.notify();
  }

  public duplicateZone(zoneId: string) {
    const target = this.state.zones.find((z) => z.id === zoneId);
    if (!target) return;
    const newZone: HabitatZone = {
      ...JSON.parse(JSON.stringify(target)),
      id: `zone_${Date.now()}`,
      name: `${target.name} (Copy)`,
      x: Math.min(this.state.mission.length - target.width - 0.2, target.x + 0.5),
      y: Math.min(this.state.mission.width - target.length - 0.2, target.y + 0.5),
    };
    this.addZone(newZone);
  }

  public selectZone(zoneId: string | null) {
    this.state.selectedZoneId = zoneId;
    this.notify();
  }

  public setOverlayToggle(key: 'showEvacuationOverlay' | 'showNoiseOverlay' | 'showDimensionsOverlay', val: boolean) {
    this.state[key] = val;
    this.notify();
  }

  public setGridSnap(val: number) {
    this.state.gridSnap = val;
    this.notify();
  }

  public loadPreset(missionId: string) {
    const preset = MISSION_PRESETS.find((m) => m.id === missionId);
    if (!preset) return;
    this.state.mission = { ...preset };
    this.recompute();
    this.pushHistory();
    this.notify();
  }

  public saveCurrentDesign(name?: string, description?: string) {
    const design: SavedHabitatDesign = {
      id: `design_${Date.now()}`,
      name: name || `${this.state.mission.name} Rev-${this.state.savedDesigns.length + 1}`,
      description: description || `Configuration with ${this.state.zones.length} compartments. Flight Score: ${this.state.layoutScore.totalScore}/100.`,
      createdAt: new Date().toLocaleDateString(),
      updatedAt: new Date().toLocaleDateString(),
      mission: { ...this.state.mission },
      zones: JSON.parse(JSON.stringify(this.state.zones)),
      score: this.state.layoutScore,
      version: 1,
    };
    this.state.savedDesigns = [design, ...this.state.savedDesigns];
    this.notify();
  }

  public loadSavedDesign(designId: string) {
    const design = this.state.savedDesigns.find((d) => d.id === designId);
    if (!design) return;
    this.state.mission = { ...design.mission };
    this.state.zones = JSON.parse(JSON.stringify(design.zones));
    this.state.selectedZoneId = null;
    this.recompute();
    this.pushHistory();
    this.notify();
  }

  private pushHistory() {
    // Truncate future if branched
    const nextHistory = this.state.history.slice(0, this.state.historyIndex + 1);
    nextHistory.push({
      zones: JSON.parse(JSON.stringify(this.state.zones)),
      mission: { ...this.state.mission },
    });
    // Keep max 30 steps
    if (nextHistory.length > 30) {
      nextHistory.shift();
    }
    this.state.history = nextHistory;
    this.state.historyIndex = nextHistory.length - 1;
  }

  public undo() {
    if (this.state.historyIndex > 0) {
      this.state.historyIndex--;
      const snapshot = this.state.history[this.state.historyIndex];
      this.state.zones = JSON.parse(JSON.stringify(snapshot.zones));
      this.state.mission = { ...snapshot.mission };
      this.recompute();
      this.notify();
    }
  }

  public redo() {
    if (this.state.historyIndex < this.state.history.length - 1) {
      this.state.historyIndex++;
      const snapshot = this.state.history[this.state.historyIndex];
      this.state.zones = JSON.parse(JSON.stringify(snapshot.zones));
      this.state.mission = { ...snapshot.mission };
      this.recompute();
      this.notify();
    }
  }
}

export const appState = new StateManager();
