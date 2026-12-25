/**
 * Data gateway wiring.
 *
 * Selects a concrete adapter at runtime: the Supabase adapter when a client is
 * available, otherwise the inert null adapter. The rest of the app depends only
 * on the `DataGateway` interface (Dependency Inversion).
 *
 * The Supabase library is lazy-loaded (see supabaseClient), so when no backend
 * is configured nothing is downloaded and `NullGateway` is used.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Bookmark, DataGateway, NewBookmark } from './types';
import { createSupabaseClient } from './supabaseClient';

/** Inert adapter: safe no-ops, used when no backend is configured. */
export class NullGateway implements DataGateway {
  readonly enabled = false;
  async recordVisit(): Promise<void> {}
  async listBookmarks(): Promise<Bookmark[]> {
    return [];
  }
  async saveBookmark(): Promise<Bookmark | null> {
    return null;
  }
  async deleteBookmark(): Promise<void> {}
}

/** Supabase-backed adapter. */
export class SupabaseGateway implements DataGateway {
  readonly enabled = true;
  constructor(private readonly client: SupabaseClient) {}

  async recordVisit(meta: { path: string; referrer?: string }): Promise<void> {
    await this.client.from('visits').insert({
      path: meta.path,
      referrer: meta.referrer ?? null,
    });
  }

  async listBookmarks(): Promise<Bookmark[]> {
    const { data, error } = await this.client
      .from('bookmarks')
      .select('id,label,target_id,sim_days,camera,created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(rowToBookmark);
  }

  async saveBookmark(bookmark: NewBookmark): Promise<Bookmark | null> {
    const { data, error } = await this.client
      .from('bookmarks')
      .insert({
        label: bookmark.label,
        target_id: bookmark.targetId,
        sim_days: bookmark.simDays,
        camera: bookmark.camera,
      })
      .select('id,label,target_id,sim_days,camera,created_at')
      .single();
    if (error) throw error;
    return data ? rowToBookmark(data) : null;
  }

  async deleteBookmark(id: string): Promise<void> {
    const { error } = await this.client.from('bookmarks').delete().eq('id', id);
    if (error) throw error;
  }
}

interface BookmarkRow {
  id: string;
  label: string;
  target_id: string;
  sim_days: number;
  camera: { radius: number; theta: number; phi: number };
  created_at: string;
}

function rowToBookmark(row: BookmarkRow): Bookmark {
  return {
    id: row.id,
    label: row.label,
    targetId: row.target_id,
    simDays: row.sim_days,
    camera: row.camera,
    createdAt: row.created_at,
  };
}

// Default to the inert gateway; upgraded in-place by initDataGateway().
let gateway: DataGateway = new NullGateway();
let initialized = false;

/** The active gateway (synchronous; starts as NullGateway). */
export function getGateway(): DataGateway {
  return gateway;
}

/**
 * Initialize the gateway once: if Supabase env is configured, lazy-load the
 * client, swap in the Supabase adapter, and record a visit. Idempotent.
 */
export async function initDataGateway(): Promise<DataGateway> {
  if (initialized) return gateway;
  initialized = true;

  const client = await createSupabaseClient();
  if (client) gateway = new SupabaseGateway(client);

  if (gateway.enabled && typeof location !== 'undefined') {
    await gateway.recordVisit({
      path: location.pathname,
      referrer: document.referrer || undefined,
    });
  }
  return gateway;
}

/** Test seam: reset the gateway to its inert default. */
export function __resetGatewayForTests(): void {
  gateway = new NullGateway();
  initialized = false;
}
