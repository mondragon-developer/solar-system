/**
 * Keplerian orbital propagation — the engine's heliocentric propagator, migrated
 * out of the monolith into a typed, tested module. Pure and framework-agnostic
 * (plain numbers / {x,y,z}); positions are returned in AU, and the scene applies
 * its scale afterwards (see core/scale.ts).
 *
 * This is a behaviour-preserving port: the same equations, in the same order,
 * with the same degrees→radians factor (Math.PI/180, matching three's DEG2RAD),
 * so propagated positions are bit-identical to the previous inline version.
 *
 * Element conventions:
 *   a  semi-major axis (AU)        e  eccentricity
 *   i  inclination (deg)           om longitude of ascending node Ω (deg)
 *   w  argument of periapsis ω (deg, = ϖ − Ω for planets)
 *   M0 mean anomaly at epoch (rad) n  mean motion (rad/day)
 */

/** Degrees → radians factor (identical to THREE.MathUtils.DEG2RAD). */
const DEG2RAD = Math.PI / 180;
const TWO_PI = Math.PI * 2;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Days between the elements' reference epoch and simulation day 0. Baked into a
 * planet's mean anomaly so sim-day 0 lands at the correct ephemeris position.
 */
export const EPOCH_OFFSET_DAYS = 9682.5;

/**
 * Solve Kepler's equation  M = E − e·sin(E)  for the eccentric anomaly E.
 * Wraps M to [−π, π), uses a Danby-style seed, then 12 fixed Newton iterations
 * (ample for every orbit in the dataset, including high-e comets).
 */
export function solveKepler(M: number, e: number): number {
  M = (((M % TWO_PI) + 3 * Math.PI) % TWO_PI) - Math.PI;
  let E = e > 0.8 ? 0.5 * (M < 0 ? -Math.PI : Math.PI) + 0.5 * M : M + e * Math.sin(M);
  for (let k = 0; k < 12; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

/** Planet/body elements as stored in the dataset. */
export interface PlanetElements {
  a: number;
  e: number;
  i: number;
  om: number;
  /** Longitude of perihelion ϖ (deg). */
  vp: number;
  /** Mean longitude at epoch L0 (deg). */
  L0: number;
}

/** Comet elements as stored in the dataset. */
export interface CometElements {
  a: number;
  e: number;
  i: number;
  om: number;
  w: number;
  /** Orbital period (days). */
  P: number;
  /** Days from epoch to perihelion. */
  periIn: number;
}

interface OrbitInit {
  a: number;
  e: number;
  i: number;
  om: number;
  w: number;
  M0: number;
  n: number;
}

/**
 * A single body's orbit. Precomputes the perifocal→ecliptic rotation so each
 * frame only solves Kepler's equation and applies the cached matrix.
 */
export class Orbit {
  readonly a: number;
  readonly e: number;
  readonly M0: number;
  readonly n: number;
  private readonly cO: number;
  private readonly sO: number;
  private readonly ci: number;
  private readonly si: number;
  private readonly cw: number;
  private readonly sw: number;

  constructor({ a, e, i, om, w, M0, n }: OrbitInit) {
    this.a = a;
    this.e = e;
    this.M0 = M0;
    this.n = n;
    this.cO = Math.cos(om * DEG2RAD);
    this.sO = Math.sin(om * DEG2RAD);
    this.ci = Math.cos(i * DEG2RAD);
    this.si = Math.sin(i * DEG2RAD);
    this.cw = Math.cos(w * DEG2RAD);
    this.sw = Math.sin(w * DEG2RAD);
  }

  /** Build an orbit for a planet/body given its elements and period (days). */
  static forPlanet(el: PlanetElements, periodDays: number): Orbit {
    const n = TWO_PI / periodDays;
    const M0 = (el.L0 - el.vp) * DEG2RAD + n * EPOCH_OFFSET_DAYS;
    return new Orbit({ a: el.a, e: el.e, i: el.i, om: el.om, w: el.vp - el.om, M0, n });
  }

  /** Build an orbit for a comet. */
  static forComet(c: CometElements): Orbit {
    const n = TWO_PI / c.P;
    return new Orbit({ a: c.a, e: c.e, i: c.i, om: c.om, w: c.w, M0: -n * c.periIn, n });
  }

  /** Heliocentric position (AU, scene axes: y is the ecliptic normal) at E. */
  posFromE(E: number): Vec3 {
    const x = this.a * (Math.cos(E) - this.e);
    const y = this.a * Math.sqrt(1 - this.e * this.e) * Math.sin(E);
    return {
      x: (this.cO * this.cw - this.sO * this.sw * this.ci) * x + (-this.cO * this.sw - this.sO * this.cw * this.ci) * y,
      z: (this.sO * this.cw + this.cO * this.sw * this.ci) * x + (-this.sO * this.sw + this.cO * this.cw * this.ci) * y,
      y: this.sw * this.si * x + this.cw * this.si * y,
    };
  }

  /** Heliocentric position (AU) at a given simulation day. */
  posAtDays(days: number): Vec3 {
    return this.posFromE(solveKepler(this.M0 + this.n * days, this.e));
  }
}
