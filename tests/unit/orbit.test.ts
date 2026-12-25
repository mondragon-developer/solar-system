import { describe, it, expect } from 'vitest';
import { solveKepler, Orbit, EPOCH_OFFSET_DAYS, type Vec3 } from '../../src/core/orbit';

const TWO_PI = Math.PI * 2;
const mag = (p: Vec3) => Math.hypot(p.x, p.y, p.z);
const wrapPi = (m: number) => (((m % TWO_PI) + 3 * Math.PI) % TWO_PI) - Math.PI;

describe('solveKepler', () => {
  it('reduces to E = M for a circular orbit', () => {
    for (const M of [0, 0.5, 1, 3, 6, -2]) {
      expect(solveKepler(M, 0)).toBeCloseTo(wrapPi(M), 12);
    }
  });

  it("satisfies E - e·sinE = M across eccentricities (incl. high-e comets)", () => {
    for (const e of [0.01, 0.1, 0.4, 0.8, 0.95, 0.967]) {
      for (const M of [0.1, 1.2, 2.5, 4.0, 5.9]) {
        const E = solveKepler(M, e);
        expect(E - e * Math.sin(E)).toBeCloseTo(wrapPi(M), 9);
      }
    }
  });
});

describe('Orbit.posFromE', () => {
  it('places periapsis of a flat, unrotated orbit on +x', () => {
    const o = new Orbit({ a: 10, e: 0.1, i: 0, om: 0, w: 0, M0: 0, n: 1 });
    const p = o.posFromE(0);
    expect(p.x).toBeCloseTo(10 * (1 - 0.1), 12); // a(1-e)
    expect(p.y).toBeCloseTo(0, 12);
    expect(p.z).toBeCloseTo(0, 12);
  });

  it('conserves the orbit-radius law |r| = a(1 - e·cosE) under rotation', () => {
    const o = new Orbit({ a: 7, e: 0.3, i: 23, om: 50, w: 110, M0: 0, n: 1 });
    expect(mag(o.posFromE(0))).toBeCloseTo(7 * (1 - 0.3), 10); // periapsis
    expect(mag(o.posFromE(Math.PI))).toBeCloseTo(7 * (1 + 0.3), 10); // apoapsis
  });

  it('inclination tilts the orbit out of the scene plane', () => {
    const flat = new Orbit({ a: 5, e: 0, i: 0, om: 0, w: 0, M0: 0, n: 1 });
    const tilted = new Orbit({ a: 5, e: 0, i: 90, om: 0, w: 90, M0: 0, n: 1 });
    expect(Math.abs(flat.posFromE(0).y)).toBeCloseTo(0, 12);
    expect(Math.abs(tilted.posFromE(0).y)).toBeGreaterThan(1);
  });
});

describe('Orbit.forPlanet / forComet', () => {
  it('propagates Earth to a ~1 AU heliocentric distance all year', () => {
    // Earth elements from the dataset.
    const earth = { a: 1, e: 0.01671, i: 1e-4, om: -11.261, vp: 102.947, L0: 100.464 };
    const o = Orbit.forPlanet(earth, 365.25);
    for (const day of [0, 90, 180, 270, 365]) {
      const r = mag(o.posAtDays(day));
      expect(r).toBeGreaterThan(1 - 0.02);
      expect(r).toBeLessThan(1 + 0.02);
    }
  });

  it('bakes the epoch offset into the planet mean anomaly', () => {
    const earth = { a: 1, e: 0.01671, i: 1e-4, om: -11.261, vp: 102.947, L0: 100.464 };
    const n = TWO_PI / 365.25;
    const o = Orbit.forPlanet(earth, 365.25);
    expect(o.n).toBeCloseTo(n, 12);
    expect(o.M0).toBeCloseTo((earth.L0 - earth.vp) * (Math.PI / 180) + n * EPOCH_OFFSET_DAYS, 10);
  });

  it("puts a comet at perihelion distance a(1-e) at its perihelion time", () => {
    // Halley: periIn days from epoch to perihelion; at day = periIn, M = 0.
    const halley = { a: 17.83, e: 0.967, i: 162.3, om: 59, w: 112, P: 27503, periIn: 12784 };
    const o = Orbit.forComet(halley);
    const r = mag(o.posAtDays(halley.periIn));
    expect(r).toBeCloseTo(halley.a * (1 - halley.e), 6);
  });
});
