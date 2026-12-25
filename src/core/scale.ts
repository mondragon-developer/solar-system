/**
 * Dual-scale mapping between physical distances and HELIOS scene units.
 *
 * The simulation's TRUE (1:1) mode uses a fixed convention:
 *   **1 scene unit = 1000 km.**
 * So a distance in km maps to scene units by ×0.001, and one astronomical unit
 * is 149 597.8707 scene units. These two constants are exactly the engine's
 * historical `A` (km→scene factor) and `i`/`E` (AU in scene units); the engine
 * now imports them from here so the scale convention lives in one typed, tested
 * place.
 *
 * (The COMPRESSED/visual mode — which squeezes the outer system so the inner
 * planets stay visible next to the Kuiper belt — is still owned by the engine's
 * scale controller and will migrate onto this module next.)
 */
import { AU_IN_KM } from './units';

/** Scene units per kilometre (1 unit = 1000 km). Engine constant `A`. */
export const SCENE_UNITS_PER_KM = 0.001;

/** One astronomical unit expressed in scene units. Engine constant `i`/`E`. */
export const AU_IN_SCENE_UNITS = 149597.8707;

/** Kilometres represented by one scene unit (inverse of SCENE_UNITS_PER_KM). */
export const KM_PER_SCENE_UNIT = 1 / SCENE_UNITS_PER_KM;

export const kmToScene = (km: number): number => km * SCENE_UNITS_PER_KM;
export const sceneToKm = (units: number): number => units * KM_PER_SCENE_UNIT;
export const auToScene = (au: number): number => au * AU_IN_SCENE_UNITS;
export const sceneToAu = (units: number): number => units / AU_IN_SCENE_UNITS;

/**
 * Internal consistency: the AU-in-scene constant must equal the AU length in km
 * scaled by the km→scene factor. Exposed so a unit test can pin it.
 */
export const EXPECTED_AU_IN_SCENE_UNITS = AU_IN_KM * SCENE_UNITS_PER_KM;

// ---------------------------------------------------------------------------
// Scale modes
//
// HELIOS can render at TRUE 1:1 scale (bodies and orbits in real proportion) or
// a VISUAL/compressed scale (outer system squeezed logarithmically so the inner
// planets stay visible next to the Kuiper belt), and morph smoothly between the
// two. Each mode answers the same questions — how big is a body, the Sun, a
// moon; how far out does a moon orbit; where does the AU sit; how close may the
// camera focus — so the engine's scale controller can swap one for another.
//
// These are exact ports of the engine's inline scale classes; the numbers are
// unchanged so the look is preserved.
// ---------------------------------------------------------------------------

export interface ScaleMode {
  readonly label: string;
  readonly isTrue: boolean;
  /** One AU, in scene units, under this mode. */
  readonly AU: number;
  /** Rendered radius (scene units) for a body of the given mean radius (km). */
  radius(km: number): number;
  /** Rendered radius (scene units) of the Sun. */
  sunRadius(): number;
  /** Rendered radius (scene units) of a moon, given its and its parent's km. */
  moonRadius(moonKm: number, parentKm: number): number;
  /** Rendered orbit distance (scene units) of a moon from its parent. */
  moonDist(distKm: number, parentKm: number): number;
  /** Nearest the camera may focus on a body of rendered radius r. */
  minFocus(r: number): number;
}

/** TRUE 1:1 scale — real proportions (1 scene unit = 1000 km). */
export class TrueScale implements ScaleMode {
  readonly label = 'TRUE SCALE 1:1';
  readonly isTrue = true;
  readonly AU = AU_IN_SCENE_UNITS;
  radius(km: number): number {
    return km * SCENE_UNITS_PER_KM;
  }
  sunRadius(): number {
    return 696.34;
  }
  moonRadius(moonKm: number, _parentKm?: number): number {
    return moonKm * SCENE_UNITS_PER_KM;
  }
  moonDist(distKm: number, _parentKm?: number): number {
    return distKm * SCENE_UNITS_PER_KM;
  }
  minFocus(r: number): number {
    return Math.max(1.04 * r, r + 0.004);
  }
}

/** VISUAL scale — logarithmically compressed so the whole system is legible. */
export class VisualScale implements ScaleMode {
  readonly label = 'VISUAL SCALE';
  readonly isTrue = false;
  readonly AU = 38;
  radius(km: number): number {
    return Math.max(0.25, 0.8 + 1.65 * Math.log10(km / 2440));
  }
  sunRadius(): number {
    return 6;
  }
  moonRadius(moonKm: number, parentKm: number): number {
    return this.radius(parentKm) * Math.max(0.07, Math.pow(moonKm / parentKm, 0.6));
  }
  moonDist(distKm: number, parentKm: number): number {
    return 2 * this.radius(parentKm) * Math.pow(distKm / parentKm, 0.4);
  }
  minFocus(r: number): number {
    return 1.15 * r;
  }
}

/**
 * MORPHING scale — a geometric (log-space) blend between VISUAL (t=0) and TRUE
 * (t=1), so toggling scale animates smoothly instead of snapping.
 */
export class MorphScale implements ScaleMode {
  readonly t: number;
  private readonly V = new VisualScale();
  private readonly T = new TrueScale();
  readonly isTrue: boolean;
  readonly label: string;
  readonly AU: number;
  constructor(t: number) {
    this.t = t;
    this.isTrue = t >= 0.999;
    this.label = t >= 0.999 ? this.T.label : t <= 0.001 ? this.V.label : 'MORPHING…';
    this.AU = this._g(this.V.AU, this.T.AU);
  }
  private _g(a: number, b: number): number {
    return Math.exp(
      Math.log(Math.max(a, 1e-12)) * (1 - this.t) + Math.log(Math.max(b, 1e-12)) * this.t
    );
  }
  radius(km: number): number {
    return this._g(this.V.radius(km), this.T.radius(km));
  }
  sunRadius(): number {
    return this._g(this.V.sunRadius(), this.T.sunRadius());
  }
  moonRadius(moonKm: number, parentKm: number): number {
    return this._g(this.V.moonRadius(moonKm, parentKm), this.T.moonRadius(moonKm, parentKm));
  }
  moonDist(distKm: number, parentKm: number): number {
    return this._g(this.V.moonDist(distKm, parentKm), this.T.moonDist(distKm, parentKm));
  }
  minFocus(r: number): number {
    return Math.max(1.04 * r, r + 0.004);
  }
}
