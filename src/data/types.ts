/**
 * Data-layer contracts (the "ports" in a ports-and-adapters design).
 *
 * The app depends on these interfaces, never on Supabase directly (Dependency
 * Inversion). Adapters live alongside: a real Supabase adapter and a null
 * adapter used when persistence is not configured.
 */

/** A saved camera view the user can return to. */
export interface Bookmark {
  id: string;
  /** Display label, e.g. "Saturn rings, backlit". */
  label: string;
  /** Target body id in the simulation, e.g. "saturn". */
  targetId: string;
  /** Simulation day offset (the engine's internal time coordinate). */
  simDays: number;
  /** Spherical camera params captured at save time. */
  camera: { radius: number; theta: number; phi: number };
  createdAt: string;
}

export type NewBookmark = Omit<Bookmark, 'id' | 'createdAt'>;

/**
 * The persistence port. Implementations must be safe to call unconditionally;
 * a disabled gateway resolves to inert values rather than throwing.
 */
export interface DataGateway {
  /** True when a real backend is wired up and reachable-in-principle. */
  readonly enabled: boolean;

  /** Best-effort, fire-and-forget analytics ping for a page view. */
  recordVisit(meta: { path: string; referrer?: string }): Promise<void>;

  listBookmarks(): Promise<Bookmark[]>;
  saveBookmark(bookmark: NewBookmark): Promise<Bookmark | null>;
  deleteBookmark(id: string): Promise<void>;
}
