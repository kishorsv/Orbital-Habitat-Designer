import { createClient, SupabaseClient } from '@supabase/supabase-js';

function getValidUrl(urlCandidate: unknown, fallback: string): string {
  if (typeof urlCandidate === 'string' && urlCandidate.trim().length > 0) {
    try {
      const parsed = new URL(urlCandidate.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      // invalid URL candidate
    }
  }
  return fallback;
}

const rawUrl =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env?.SUPABASE_URL);

const supabaseUrl = getValidUrl(rawUrl, 'https://orbital-habitat-placeholder.supabase.co');

const rawAnonKey =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_ANON_KEY) ||
  (typeof process !== 'undefined' && process.env?.SUPABASE_ANON_KEY);

const supabaseAnonKey =
  typeof rawAnonKey === 'string' && rawAnonKey.trim().length > 10
    ? rawAnonKey.trim()
    : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.placeholder';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    !supabaseUrl.includes('placeholder') &&
    supabaseAnonKey &&
    !supabaseAnonKey.includes('placeholder')
);

// Safe browser / client Supabase instance
function initClient(): SupabaseClient {
  try {
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  } catch (err) {
    console.warn('[Supabase] Initializing with safe dummy fallback client:', err);
    return createClient('https://orbital-habitat-placeholder.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.placeholder');
  }
}

export const supabase: SupabaseClient = initClient();

// Server-side privileged client factory (Node.js only)
export function createServerSupabaseClient(): SupabaseClient {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    supabaseAnonKey;
  return createClient(supabaseUrl, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
