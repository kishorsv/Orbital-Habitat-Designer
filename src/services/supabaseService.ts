import { isSupabaseConfigured, supabase } from '../lib/supabase.ts';
import { HabitatZone, LayoutScore, MissionConfig, SavedHabitatDesign, ValidationSummary } from '../types.ts';

export interface SupabaseAuthResult {
  user: any | null;
  error: string | null;
}

export const supabaseService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  // ==========================================
  // AUTHENTICATION
  // ==========================================
  async signUp(email: string, password: string, displayName?: string): Promise<SupabaseAuthResult> {
    if (!isSupabaseConfigured) {
      return { user: { email, id: `user_${Date.now()}` }, error: null };
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName || email.split('@')[0],
          role: 'Flight Architect',
        },
      },
    });
    return { user: data?.user || null, error: error?.message || null };
  },

  async signIn(email: string, password: string): Promise<SupabaseAuthResult> {
    if (!isSupabaseConfigured) {
      return { user: { email, id: `user_${Date.now()}` }, error: null };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { user: data?.user || null, error: error?.message || null };
  },

  async signOut(): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured) return { error: null };
    const { error } = await supabase.auth.signOut();
    return { error: error?.message || null };
  },

  async resetPassword(email: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured) return { error: null };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    return { error: error?.message || null };
  },

  async getSession() {
    if (!isSupabaseConfigured) return null;
    const { data } = await supabase.auth.getSession();
    return data.session;
  },

  onAuthStateChange(callback: (user: any | null) => void) {
    if (!isSupabaseConfigured) return () => {};
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user || null);
    });
    return () => data.subscription.unsubscribe();
  },

  // ==========================================
  // HABITAT DESIGNS (CRUD)
  // ==========================================
  async getHabitats(): Promise<SavedHabitatDesign[]> {
    if (!isSupabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from('habitat_designs')
        .select(`
          id,
          name,
          description,
          geometry,
          total_score,
          mission_config,
          layout_score,
          created_at,
          updated_at,
          version,
          habitat_zones (*)
        `)
        .order('updated_at', { ascending: false });

      if (error || !data) return [];

      return data.map((h: any) => ({
        id: h.id,
        name: h.name,
        description: h.description || `${h.geometry} habitat configuration`,
        createdAt: new Date(h.created_at || Date.now()).toLocaleDateString(),
        updatedAt: new Date(h.updated_at || Date.now()).toLocaleDateString(),
        mission: h.mission_config,
        zones: (h.habitat_zones || []).map((z: any) => ({
          id: z.zone_id || z.id,
          name: z.name,
          type: z.type,
          category: z.category,
          x: Number(z.x),
          y: Number(z.y),
          width: Number(z.width),
          length: Number(z.length),
          height: Number(z.height || 2.4),
          rotation: Number(z.rotation || 0),
          noiseEmission: Number(z.noise_emission || 50),
          noiseSensitivity: Number(z.noise_sensitivity || 3),
          privacyLevel: z.privacy_level || 'public',
          occupancy: Number(z.occupancy || 1),
          color: z.color || '#287BFF',
          icon: z.icon || '◫',
          notes: z.notes,
        })),
        score: h.layout_score || { totalScore: h.total_score || 0 },
        version: h.version || 1,
      }));
    } catch (e) {
      console.warn('Supabase getHabitats fallback:', e);
      return [];
    }
  },

  async saveHabitat(payload: {
    id?: string;
    name: string;
    description?: string;
    missionConfig: MissionConfig;
    geometry: string;
    zones: HabitatZone[];
    validationSummary?: ValidationSummary | null;
    layoutScore?: LayoutScore | null;
    totalScore?: number;
  }): Promise<{ id: string } | null> {
    if (!isSupabaseConfigured) return null;
    try {
      const user = (await supabase.auth.getUser())?.data?.user;
      const userId = user?.id || '00000000-0000-0000-0000-000000000000';

      const habitatRecord = {
        name: payload.name,
        description: payload.description,
        user_id: userId,
        geometry: payload.geometry,
        total_score: payload.totalScore || payload.layoutScore?.totalScore || 0,
        mission_config: payload.missionConfig,
        validation_summary: payload.validationSummary,
        layout_score: payload.layoutScore,
        updated_at: new Date().toISOString(),
      };

      let designId = payload.id;
      if (designId && !designId.startsWith('saved_')) {
        await supabase.from('habitat_designs').update(habitatRecord).eq('id', designId);
      } else {
        const { data, error } = await supabase
          .from('habitat_designs')
          .insert({ ...habitatRecord, created_at: new Date().toISOString() })
          .select('id')
          .single();
        if (error || !data) throw error;
        designId = data.id;
      }

      // Sync zones
      if (designId) {
        await supabase.from('habitat_zones').delete().eq('design_id', designId);

        const zoneRows = payload.zones.map((z, idx) => ({
          design_id: designId,
          zone_id: z.id,
          name: z.name,
          type: z.type,
          category: z.category,
          x: z.x,
          y: z.y,
          width: z.width,
          length: z.length,
          height: z.height || 2.4,
          rotation: z.rotation || 0,
          noise_emission: z.noiseEmission || 50,
          noise_sensitivity: z.noiseSensitivity || 3,
          privacy_level: z.privacyLevel || 'public',
          occupancy: z.occupancy || 1,
          color: z.color || '#287BFF',
          icon: z.icon || '◫',
          sort_order: idx,
        }));

        await supabase.from('habitat_zones').insert(zoneRows);
      }

      return { id: designId! };
    } catch (e) {
      console.warn('Supabase saveHabitat error:', e);
      return null;
    }
  },

  async deleteHabitat(id: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    try {
      await supabase.from('habitat_zones').delete().eq('design_id', id);
      const { error } = await supabase.from('habitat_designs').delete().eq('id', id);
      return !error;
    } catch (e) {
      return false;
    }
  },

  // ==========================================
  // REALTIME SUBSCRIPTION
  // ==========================================
  subscribeToChanges(onUpdate: (payload: any) => void) {
    if (!isSupabaseConfigured) return () => {};

    const channel = supabase
      .channel('orbital-habitat-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'habitat_designs' },
        (payload) => {
          onUpdate({ type: 'HABITAT_CHANGE', payload });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'habitat_zones' },
        (payload) => {
          onUpdate({ type: 'ZONE_CHANGE', payload });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
