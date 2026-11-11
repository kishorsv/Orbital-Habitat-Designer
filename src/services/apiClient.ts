import { auth } from '../lib/firebase.ts';
import { HabitatZone, MissionConfig, LayoutScore, ValidationSummary } from '../types.ts';

let cachedToken: string | null = null;

async function getAuthHeader(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      cachedToken = await currentUser.getIdToken();
      headers['Authorization'] = `Bearer ${cachedToken}`;
      return headers;
    } catch (e) {
      console.warn('Failed to get user ID token:', e);
    }
  }

  // Fallback to local operator identifier
  const storedOperatorId = localStorage.getItem('orbital_operator_uid') || 'usr_guest_operator';
  headers['x-operator-uid'] = storedOperatorId;
  return headers;
}

export const apiClient = {
  // Profiles
  async syncProfile(userData?: any) {
    const headers = await getAuthHeader();
    const res = await fetch('/api/auth/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify(userData || {}),
    });
    return res.json();
  },

  async getProfile() {
    const headers = await getAuthHeader();
    const res = await fetch('/api/profile', { headers });
    return res.json();
  },

  // Missions
  async getMissions() {
    const headers = await getAuthHeader();
    const res = await fetch('/api/missions', { headers });
    if (!res.ok) throw new Error('Failed to fetch missions');
    return res.json();
  },

  async createMission(mission: Partial<MissionConfig>) {
    const headers = await getAuthHeader();
    const res = await fetch('/api/missions', {
      method: 'POST',
      headers,
      body: JSON.stringify(mission),
    });
    return res.json();
  },

  async updateMission(id: string, mission: Partial<MissionConfig>) {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/missions/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(mission),
    });
    return res.json();
  },

  // Habitats (CRUD)
  async getHabitats() {
    const headers = await getAuthHeader();
    const res = await fetch('/api/habitats', { headers });
    if (!res.ok) throw new Error('Failed to fetch habitats');
    return res.json();
  },

  async getHabitatById(id: string) {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/habitats/${id}`, { headers });
    if (!res.ok) throw new Error('Habitat not found');
    return res.json();
  },

  async saveHabitat(data: {
    id?: string;
    missionId?: string;
    name: string;
    description?: string;
    missionConfig: MissionConfig;
    geometry: string;
    zones: HabitatZone[];
    validationSummary?: ValidationSummary | null;
    layoutScore?: LayoutScore | null;
    totalScore?: number;
    thumbnail?: string;
  }) {
    const headers = await getAuthHeader();
    const url = data.id ? `/api/habitats/${data.id}` : '/api/habitats';
    const method = data.id ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to save habitat');
    return res.json();
  },

  async deleteHabitat(id: string) {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/habitats/${id}`, {
      method: 'DELETE',
      headers,
    });
    return res.json();
  },

  async duplicateHabitat(id: string, name?: string) {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/habitats/${id}/duplicate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name }),
    });
    return res.json();
  },

  // Versions
  async getVersions(designId: string) {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/habitats/${designId}/versions`, { headers });
    return res.json();
  },

  async createVersionCheckpoint(designId: string, summary?: string) {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/habitats/${designId}/versions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ summary }),
    });
    return res.json();
  },

  async restoreVersion(designId: string, versionId: string) {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/habitats/${designId}/restore`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ versionId }),
    });
    return res.json();
  },

  // Reports
  async getReports() {
    const headers = await getAuthHeader();
    const res = await fetch('/api/reports', { headers });
    return res.json();
  },

  async saveReport(data: any) {
    const headers = await getAuthHeader();
    const res = await fetch('/api/reports/generate', {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // Dashboard stats
  async getDashboardStats() {
    const headers = await getAuthHeader();
    const res = await fetch('/api/dashboard/stats', { headers });
    if (!res.ok) throw new Error('Failed to fetch dashboard stats');
    return res.json();
  },

  // AI Assistant
  async askAi(data: {
    prompt: string;
    mission: MissionConfig;
    zones: HabitatZone[];
    validationSummary?: any;
    score?: any;
    structuralStress?: any;
  }) {
    const headers = await getAuthHeader();
    const res = await fetch('/api/ai/assistant', {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return res.json();
  },
};

// ==========================================
// REAL-TIME WEBSOCKET SYNCHRONIZATION
// ==========================================
type RealtimeCallback = (data: { type: string; payload: any }) => void;

class RealtimeSyncManager {
  private socket: WebSocket | null = null;
  private listeners = new Set<RealtimeCallback>();
  private reconnectAttempts = 0;
  private isConnected = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isUnloading = false;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.isUnloading = true;
        this.cleanupSocket(1001, 'Window navigation/reload');
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && !this.isConnected && !this.isUnloading) {
          this.connect();
        }
      });
    }
    this.connect();
  }

  private cleanupSocket(code = 1000, reason = 'Normal closure') {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      if (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING) {
        try {
          this.socket.close(code, reason);
        } catch {
          // ignore closed socket
        }
      }
      this.socket = null;
    }
  }

  public connect() {
    if (this.isUnloading) return;
    if (this.socket && (this.socket.readyState === WebSocket.CONNECTING || this.socket.readyState === WebSocket.OPEN)) {
      return;
    }

    this.cleanupSocket();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        console.log('📡 Real-time orbital telemetry synchronization online.');
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          for (const cb of this.listeners) {
            cb(data);
          }
        } catch (e) {
          console.warn('Realtime message decode error:', e);
        }
      };

      this.socket.onclose = (event: CloseEvent) => {
        this.isConnected = false;
        // Code 1001 means "Going Away" (e.g. page navigating away, window unloading, or dev server reloading)
        // Code 1000 means "Normal Closure"
        // Neither of these is a fatal application error.
        if (this.isUnloading || event.code === 1000) {
          return;
        }
        this.scheduleReconnect();
      };

      this.socket.onerror = () => {
        this.isConnected = false;
        // onclose handles scheduleReconnect
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.isUnloading) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    this.reconnectAttempts++;
    const delay = Math.min(10000, 1000 * Math.pow(1.5, this.reconnectAttempts));
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  public subscribe(cb: RealtimeCallback): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public broadcast(type: string, payload: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type, payload }));
    }
  }

  public getStatus(): boolean {
    return this.isConnected;
  }
}

export const realtimeSync = new RealtimeSyncManager();
