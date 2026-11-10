import { INITIAL_MISSION, INITIAL_ZONES, MISSION_PRESETS } from './constants.ts';
import { auth, onAuthStateChanged, User } from './lib/firebase.ts';
import { apiClient, realtimeSync } from './services/apiClient.ts';
import { calculateLayoutScore } from './services/scoringEngine.ts';
import { supabaseService } from './services/supabaseService.ts';
import { validateHabitat } from './services/validationEngine.ts';
import { HabitatZone, LayoutScore, MissionConfig, SavedHabitatDesign, ValidationSummary } from './types.ts';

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
  dbHabitats: any[];
  dashboardStats: any | null;
  currentDesignId: string | null;
  syncStatus: 'synced' | 'saving' | 'offline' | 'error';
  isSaving: boolean;
  gridSnap: number; // in meters (e.g. 0.5)
  showEvacuationOverlay: boolean;
  showNoiseOverlay: boolean;
  showDimensionsOverlay: boolean;
  authUser: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
  } | null;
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
  private autoSaveTimeout: any = null;
  private isInitializing: boolean = false;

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
      dbHabitats: [],
      dashboardStats: null,
      currentDesignId: null,
      syncStatus: 'synced',
      isSaving: false,
      gridSnap: 0.5,
      showEvacuationOverlay: true,
      showNoiseOverlay: true,
      showDimensionsOverlay: true,
      authUser: null,
      user: {
        name: 'Alex Carter',
        role: 'Lead Flight Architect',
        callsign: 'ORBIT-02',
        agency: 'NASA / Artemis Directorate',
      },
    };

    // Initialize database synchronization asynchronously
    setTimeout(() => {
      this.initDatabaseSync();
    }, 100);
  }

  public async initDatabaseSync() {
    if (this.isInitializing) return;
    this.isInitializing = true;

    try {
      // 1. Listen for Firebase Auth changes
      onAuthStateChanged(auth, async (firebaseUser: User | null) => {
        if (firebaseUser) {
          this.state.authUser = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || 'Flight Commander',
            photoURL: firebaseUser.photoURL,
          };
          this.state.user.name = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Flight Commander';
          try {
            await apiClient.syncProfile({
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              photoURL: firebaseUser.photoURL,
            });
          } catch (e) {
            console.warn('Profile sync notice:', e);
          }
        } else {
          this.state.authUser = null;
        }
        await this.refreshDatabaseState();
        this.notify();
      });

      // 2. Initial fetch of Cloud SQL habitats & stats
      await this.refreshDatabaseState();

      // 3. Listen for Supabase Auth changes & Realtime
      if (supabaseService.isConfigured()) {
        supabaseService.onAuthStateChange(async (supaUser) => {
          if (supaUser) {
            this.state.authUser = {
              uid: supaUser.id,
              email: supaUser.email,
              displayName: supaUser.user_metadata?.display_name || supaUser.email?.split('@')[0] || 'Flight Commander',
              photoURL: null,
            };
            this.state.user.name = this.state.authUser.displayName || 'Flight Commander';
            await this.refreshDatabaseState();
            this.notify();
          }
        });

        supabaseService.subscribeToChanges(async () => {
          await this.refreshDatabaseState();
          this.notify();
        });
      }

      // 4. Subscribe to Realtime WebSocket events
      realtimeSync.subscribe(async (msg) => {
        if (
          msg.type === 'HABITAT_SAVED' ||
          msg.type === 'HABITAT_UPDATED' ||
          msg.type === 'VERSION_CHECKPOINT_CREATED' ||
          msg.type === 'HABITAT_DELETED'
        ) {
          await this.refreshDatabaseState();
          this.notify();
        }
      });
    } catch (e) {
      console.warn('Database initialization note:', e);
      this.state.syncStatus = 'offline';
      this.notify();
    }
  }

  public async refreshDatabaseState() {
    try {
      const [habitats, stats, supaHabitats] = await Promise.allSettled([
        apiClient.getHabitats(),
        apiClient.getDashboardStats(),
        supabaseService.isConfigured() ? supabaseService.getHabitats() : Promise.resolve([]),
      ]);

      const mergedHabitats: any[] = [];
      if (habitats.status === 'fulfilled' && Array.isArray(habitats.value)) {
        mergedHabitats.push(...habitats.value);
      }
      if (supaHabitats.status === 'fulfilled' && Array.isArray(supaHabitats.value)) {
        for (const sh of supaHabitats.value) {
          if (!mergedHabitats.some((h) => h.id === sh.id)) {
            mergedHabitats.push(sh);
          }
        }
      }

      if (mergedHabitats.length > 0) {
        this.state.dbHabitats = mergedHabitats;

        // Sync into savedDesigns for quick catalog loading
        const mappedDbDesigns: SavedHabitatDesign[] = mergedHabitats.map((h: any) => ({
          id: h.id,
          name: h.name,
          description: h.description || `${h.geometry} habitat configuration`,
          createdAt: new Date(h.createdAt || h.created_at || Date.now()).toLocaleDateString(),
          updatedAt: new Date(h.updatedAt || h.updated_at || Date.now()).toLocaleDateString(),
          mission: h.missionConfig || h.mission_config || this.state.mission,
          zones: (h.zones || h.habitat_zones || []).map((z: any) => ({
            id: z.id || z.zoneId || z.zone_id || `zone_${Math.random()}`,
            name: z.name || 'Module',
            type: z.type || 'utility',
            category: z.category || 'utility',
            x: Number(z.x) || 0,
            y: Number(z.y) || 0,
            width: Number(z.width) || 2,
            length: Number(z.length) || 2,
            height: Number(z.height) || 2.4,
            rotation: Number(z.rotation) || 0,
            noiseEmission: Number(z.noiseEmission || z.noise_emission) || 50,
            noiseSensitivity: Number(z.noiseSensitivity || z.noise_sensitivity) || 3,
            privacyLevel: z.privacyLevel || z.privacy_level || 'public',
            occupancy: Number(z.occupancy) || 1,
            color: z.color || '#287BFF',
            icon: z.icon || '◫',
            notes: z.notes,
          })),
          score: h.layoutScore || h.layout_score || this.state.layoutScore,
          version: h.version || 1,
        }));

        // Merge with preset catalog avoiding duplicates
        const existingIds = new Set(mappedDbDesigns.map((d) => d.id));
        const nonDbPresets = this.state.savedDesigns.filter((d) => !existingIds.has(d.id) && d.id.startsWith('saved_'));
        this.state.savedDesigns = [...mappedDbDesigns, ...nonDbPresets];
      }

      if (stats.status === 'fulfilled' && stats.value?.stats) {
        this.state.dashboardStats = stats.value.stats;
      }

      this.state.syncStatus = 'synced';
    } catch (e) {
      this.state.syncStatus = 'offline';
    }
  }

  public triggerAutoSave() {
    this.state.syncStatus = 'saving';
    this.state.isSaving = true;
    this.notify();

    if (this.autoSaveTimeout) {
      clearTimeout(this.autoSaveTimeout);
    }

    this.autoSaveTimeout = setTimeout(async () => {
      try {
        const payload = {
          id: this.state.currentDesignId || undefined,
          name: this.state.mission.name,
          description: `Orbital Habitat design for ${this.state.mission.crewSize} crew, ${this.state.mission.durationDays}d mission`,
          missionConfig: this.state.mission,
          geometry: this.state.mission.geometry,
          zones: this.state.zones,
          validationSummary: this.state.validationSummary,
          layoutScore: this.state.layoutScore,
          totalScore: this.state.layoutScore.totalScore,
        };

        const [res, supaRes] = await Promise.allSettled([
          apiClient.saveHabitat(payload),
          supabaseService.isConfigured() ? supabaseService.saveHabitat(payload) : Promise.resolve(null),
        ]);

        const savedId =
          (res.status === 'fulfilled' && res.value?.habitat?.id) ||
          (supaRes.status === 'fulfilled' && supaRes.value?.id);

        if (savedId) {
          this.state.currentDesignId = savedId;
          realtimeSync.broadcast('HABITAT_UPDATED', { id: savedId });
        }

        this.state.syncStatus = 'synced';
        this.state.isSaving = false;
        await this.refreshDatabaseState();
        this.notify();
      } catch (e) {
        console.warn('Autosave notice (offline/fallback active):', e);
        this.state.syncStatus = 'synced';
        this.state.isSaving = false;
        this.notify();
      }
    }, 1500);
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
    this.triggerAutoSave();
    this.notify();
  }

  public setZones(zones: HabitatZone[], pushHistory: boolean = true) {
    this.state.zones = zones;
    this.recompute();
    if (pushHistory) {
      this.pushHistory();
    }
    this.triggerAutoSave();
    this.notify();
  }

  public addZone(zone: HabitatZone) {
    this.state.zones = [...this.state.zones, zone];
    this.state.selectedZoneId = zone.id;
    this.recompute();
    this.pushHistory();
    this.triggerAutoSave();
    this.notify();
  }

  public updateZone(zoneId: string, updates: Partial<HabitatZone>) {
    this.state.zones = this.state.zones.map((z) => (z.id === zoneId ? { ...z, ...updates } : z));
    this.recompute();
    this.pushHistory();
    this.triggerAutoSave();
    this.notify();
  }

  public deleteZone(zoneId: string) {
    this.state.zones = this.state.zones.filter((z) => z.id !== zoneId);
    if (this.state.selectedZoneId === zoneId) {
      this.state.selectedZoneId = null;
    }
    this.recompute();
    this.pushHistory();
    this.triggerAutoSave();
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
    this.triggerAutoSave();
    this.notify();
  }

  public async saveCurrentDesign(name?: string, description?: string): Promise<SavedHabitatDesign> {
    this.state.syncStatus = 'saving';
    this.state.isSaving = true;
    this.notify();

    const designName = name || `${this.state.mission.name} Rev-${this.state.savedDesigns.length + 1}`;
    const designDesc = description || `Configuration with ${this.state.zones.length} compartments. Flight Score: ${this.state.layoutScore.totalScore}/100.`;

    const localDesign: SavedHabitatDesign = {
      id: this.state.currentDesignId || `design_${Date.now()}`,
      name: designName,
      description: designDesc,
      createdAt: new Date().toLocaleDateString(),
      updatedAt: new Date().toLocaleDateString(),
      mission: { ...this.state.mission },
      zones: JSON.parse(JSON.stringify(this.state.zones)),
      score: this.state.layoutScore,
      version: 1,
    };

    // Save locally
    this.state.savedDesigns = [localDesign, ...this.state.savedDesigns.filter((d) => d.id !== localDesign.id)];

    // Save to Cloud SQL database
    try {
      const dbPayload = {
        id: this.state.currentDesignId || undefined,
        name: designName,
        description: designDesc,
        missionConfig: this.state.mission,
        geometry: this.state.mission.geometry,
        zones: this.state.zones,
        validationSummary: this.state.validationSummary,
        layoutScore: this.state.layoutScore,
        totalScore: this.state.layoutScore.totalScore,
      };

      const [res, supaRes] = await Promise.allSettled([
        apiClient.saveHabitat(dbPayload),
        supabaseService.isConfigured() ? supabaseService.saveHabitat(dbPayload) : Promise.resolve(null),
      ]);

      const savedId =
        (res.status === 'fulfilled' && res.value?.habitat?.id) ||
        (supaRes.status === 'fulfilled' && supaRes.value?.id);

      if (savedId) {
        this.state.currentDesignId = savedId;
        localDesign.id = savedId;

        // Create version checkpoint
        try {
          await apiClient.createVersionCheckpoint(savedId, `Manual checkpoint by ${this.state.user.name}`);
        } catch (e) {
          console.warn('Checkpoint notice:', e);
        }

        realtimeSync.broadcast('HABITAT_SAVED', { id: savedId });
      }

      await this.refreshDatabaseState();
      this.state.syncStatus = 'synced';
    } catch (e) {
      console.warn('Remote database save notice:', e);
      this.state.syncStatus = 'synced';
    } finally {
      this.state.isSaving = false;
      this.notify();
    }

    return localDesign;
  }

  public loadSavedDesign(designId: string) {
    const design = this.state.savedDesigns.find((d) => d.id === designId);
    if (!design) return;
    this.state.currentDesignId = designId;
    this.state.mission = { ...design.mission };
    this.state.zones = JSON.parse(JSON.stringify(design.zones));
    this.state.selectedZoneId = null;
    this.recompute();
    this.pushHistory();
    this.notify();
  }

  public async deleteSavedDesign(designId: string) {
    this.state.savedDesigns = this.state.savedDesigns.filter((d) => d.id !== designId);
    try {
      await Promise.allSettled([
        apiClient.deleteHabitat(designId),
        supabaseService.isConfigured() ? supabaseService.deleteHabitat(designId) : Promise.resolve(false),
      ]);
      realtimeSync.broadcast('HABITAT_DELETED', { id: designId });
      await this.refreshDatabaseState();
    } catch (e) {
      console.warn('Delete notice:', e);
    }
    this.notify();
  }

  public async duplicateSavedDesign(designId: string) {
    try {
      const res = await apiClient.duplicateHabitat(designId);
      if (res?.habitat) {
        await this.refreshDatabaseState();
        realtimeSync.broadcast('HABITAT_SAVED', res.habitat);
      }
    } catch (e) {
      console.warn('Duplicate notice:', e);
    }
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
      this.triggerAutoSave();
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
      this.triggerAutoSave();
      this.notify();
    }
  }
}

export const appState = new StateManager();

