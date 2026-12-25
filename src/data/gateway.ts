/**
 * Data gateway wiring.
 *
 * Selects a concrete adapter at runtime: the Supabase adapter when a client is
 * available, otherwise the inert null adapter. The rest of the app depends only
 * on the `DataGateway` interface.
 */
import type { Bookmark, DataGateway, NewBookmark } from './types';
import { getSupabaseClient } from './supabaseClient';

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
  constructor(private readonly client: NonNullable<ReturnType<typeof getSupabaseClient>>) {}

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

let gateway: DataGateway | undefined;

/** Resolve (and memoize) the active gateway. */
export function getGateway(): DataGateway {
  if (gateway) return gateway;
  const client = getSupabaseClient();
  gateway = client ? new SupabaseGateway(client) : new NullGateway();
  return gateway;
}

/**
 * Initialize the gateway and record a visit. Called once from main.ts.
 * Resolves to the gateway so callers can introspect `.enabled`.
 */
export async function initDataGateway(): Promise<DataGateway> {
  const g = getGateway();
  if (g.enabled && typeof location !== 'undefined') {
    await g.recordVisit({ path: location.pathname, referrer: document.referrer || undefined });
  }
  return g;
}

/** Test seam: reset the memoized gateway (used by unit tests). */
export function __resetGatewayForTests(): void {
  gateway = undefined;
}
