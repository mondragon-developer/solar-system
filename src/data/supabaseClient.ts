/**
 * Supabase client factory (lazy).
 *
 * The `@supabase/supabase-js` library is loaded with a dynamic import so it is
 * code-split into its own chunk and only downloaded when a backend is actually
 * configured — it never weighs on the first paint of the visualization.
 *
 * Returns a configured client, or `null` when the env vars are absent (local
 * dev without a backend, preview builds, tests). Callers must treat `null` as
 * "persistence disabled" rather than an error.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export function isSupabaseConfigured(): boolean {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}

export async function createSupabaseClient(): Promise<SupabaseClient | null> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const { createClient } = await import('@supabase/supabase-js');
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}
