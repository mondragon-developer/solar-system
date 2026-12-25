/**
 * Canonical Keplerian orbital mechanics — pure, dependency-free functions.
 *
 * This is the typed, unit-tested target the engine's inline propagation will
 * migrate onto. Everything here is framework-agnostic (plain numbers / {x,y,z}),
 * so it can be tested without a renderer and reused anywhere.
 *
 * Conventions: angles in radians unless a name says `Deg`. Classical elements:
 *   a  semi-major axis, e eccentricity, i inclination,
 *   om longitude of ascending node (Ω), w argument of periapsis (ω).
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Classical orbital elements (angles in radians). */
export interface Elements {
  a: number;
  e: number;
  i: number;
  om: number;
  w: number;
}

const TWO_PI = Math.PI * 2;

/** Wrap an angle into [0, 2π). */
export const wrapAngle = (m: number): number => {
  const r = m % TWO_PI;
  return r < 0 ? r + TWO_PI : r;
};

/**
 * Solve Kepler's equation  M = E − e·sin(E)  for the eccentric anomaly E,
 * via Newton–Raphson. Converges in a handful of iterations for e < 1.
 */
export function solveEccentricAnomaly(
  meanAnomaly: number,
  e: number,
  tolerance = 1e-10,
  maxIterations = 50
): number {
  const M = wrapAngle(meanAnomaly);
  // Good initial guess (Danby): better than M for high e.
  let E = e < 0.8 ? M : Math.PI;
  for (let k = 0; k < maxIterations; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < tolerance) break;
  }
  return E;
}

/** True anomaly ν from eccentric anomaly E. */
export function trueAnomalyFromEccentric(E: number, e: number): number {
  return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
}

/** Orbital radius (distance from the focus) at eccentric anomaly E. */
export function radiusAtEccentric(a: number, e: number, E: number): number {
  return a * (1 - e * Math.cos(E));
}

/** Mean anomaly at time t (days) given mean anomaly M0 and orbital period P (days). */
export function meanAnomalyAt(M0: number, periodDays: number, t: number): number {
  return wrapAngle(M0 + (TWO_PI * t) / periodDays);
}

/** Position in the perifocal (orbital) plane: periapsis along +x. */
export function positionInPlane(a: number, e: number, E: number): { x: number; y: number } {
  return {
    x: a * (Math.cos(E) - e),
    y: a * Math.sqrt(1 - e * e) * Math.sin(E),
  };
}

/**
 * Full heliocentric position from elements at a given eccentric anomaly.
 * Applies the standard 3-rotation (argument of periapsis ω, inclination i,
 * node Ω). The y axis is "up" (ecliptic normal), matching the scene.
 */
export function positionFromElements(el: Elements, E: number): Vec3 {
  const { a, e, i, om, w } = el;
  const { x: px, y: py } = positionInPlane(a, e, E);

  const cosw = Math.cos(w);
  const sinw = Math.sin(w);
  const coso = Math.cos(om);
  const sino = Math.sin(om);
  const cosi = Math.cos(i);
  const sini = Math.sin(i);

  // Rotate perifocal → ecliptic. (X, Y) are in-plane; Z is the ecliptic normal.
  const X = (cosw * coso - sinw * sino * cosi) * px + (-sinw * coso - cosw * sino * cosi) * py;
  const Y = (cosw * sino + sinw * coso * cosi) * px + (-sinw * sino + cosw * coso * cosi) * py;
  const Z = (sinw * sini) * px + (cosw * sini) * py;

  // Scene uses y-up: map ecliptic normal (Z) to scene y.
  return { x: X, y: Z, z: Y };
}
