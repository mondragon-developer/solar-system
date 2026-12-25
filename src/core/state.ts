/**
 * Reactive state store — the single source of truth for what the camera is
 * focused on, the current level of detail, simulation time and speed, and the
 * toggles (drift, pulse). A tiny observable: `set` notifies subscribers only
 * when a value actually changes.
 *
 * Migrated from the engine's inline store; behaviour is unchanged.
 */

export interface HeliosState {
  /** The currently selected body (engine body object), or null. */
  selected: unknown | null;
  /** Level of detail: 0 = system, 1 = orbit, 2 = surface. */
  level: number;
  /** Simulation speed multiplier. */
  speed: number;
  /** Simulation time, in days from the epoch. */
  simDays: number;
  /** Surface relief exaggeration factor. */
  exag: number;
  /** Galactic-drift trails on/off. */
  drift: boolean;
  /** Light-pulse (photon) animation on/off. */
  pulse: boolean;
}

type Key = keyof HeliosState;

export class State {
  readonly s: HeliosState = {
    selected: null,
    level: 0,
    speed: 1,
    simDays: 0,
    exag: 15,
    drift: false,
    pulse: false,
  };
  private readonly subs: Record<string, Array<(value: any) => void>> = {};

  /** Subscribe to changes of one key. */
  on<K extends Key>(key: K, fn: (value: HeliosState[K]) => void): void {
    (this.subs[key] ??= []).push(fn as (value: any) => void);
  }

  /** Set a key; notifies subscribers only if the value changed. */
  set<K extends Key>(key: K, value: HeliosState[K]): void {
    if (this.s[key] !== value) {
      this.s[key] = value;
      (this.subs[key] || []).forEach((fn) => fn(value));
    }
  }

  get<K extends Key>(key: K): HeliosState[K] {
    return this.s[key];
  }
}
