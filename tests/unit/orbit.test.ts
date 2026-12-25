import { describe, it, expect } from 'vitest';
import {
  wrapAngle,
  solveEccentricAnomaly,
  trueAnomalyFromEccentric,
  radiusAtEccentric,
  meanAnomalyAt,
  positionInPlane,
  positionFromElements,
} from '../../src/core/orbit';

const TWO_PI = Math.PI * 2;

describe('orbit: wrapAngle', () => {
  it('maps into [0, 2π)', () => {
    expect(wrapAngle(0)).toBe(0);
    expect(wrapAngle(TWO_PI)).toBeCloseTo(0, 12);
    expect(wrapAngle(-Math.PI)).toBeCloseTo(Math.PI, 12);
  });
});

describe('orbit: solveEccentricAnomaly', () => {
  it('reduces to E = M for a circular orbit', () => {
    for (const M of [0, 0.5, 1, 3, 6]) {
      expect(solveEccentricAnomaly(M, 0)).toBeCloseTo(wrapAngle(M), 10);
    }
  });

  it("satisfies Kepler's equation E - e·sinE = M for various e", () => {
    for (const e of [0.01, 0.1, 0.4, 0.8, 0.95]) {
      for (const M of [0.1, 1.2, 2.5, 4.0, 5.9]) {
        const E = solveEccentricAnomaly(M, e);
        expect(E - e * Math.sin(E)).toBeCloseTo(wrapAngle(M), 8);
      }
    }
  });
});

describe('orbit: anomalies & radius', () => {
  it('true anomaly equals eccentric anomaly at 0 and π', () => {
    expect(trueAnomalyFromEccentric(0, 0.3)).toBeCloseTo(0, 12);
    expect(trueAnomalyFromEccentric(Math.PI, 0.3)).toBeCloseTo(Math.PI, 12);
  });

  it('radius is periapsis at E=0 and apoapsis at E=π', () => {
    const a = 5;
    const e = 0.2;
    expect(radiusAtEccentric(a, e, 0)).toBeCloseTo(a * (1 - e), 12); // periapsis
    expect(radiusAtEccentric(a, e, Math.PI)).toBeCloseTo(a * (1 + e), 12); // apoapsis
  });

  it('meanAnomalyAt advances by one full turn over one period', () => {
    const M0 = 0.5;
    expect(meanAnomalyAt(M0, 365, 0)).toBeCloseTo(wrapAngle(M0), 12);
    expect(meanAnomalyAt(M0, 365, 365)).toBeCloseTo(wrapAngle(M0), 12);
    expect(meanAnomalyAt(M0, 365, 365 / 2)).toBeCloseTo(wrapAngle(M0 + Math.PI), 12);
  });
});

describe('orbit: positions', () => {
  it('perifocal periapsis sits on +x at distance a(1-e)', () => {
    const { x, y } = positionInPlane(5, 0.2, 0);
    expect(x).toBeCloseTo(5 * (1 - 0.2), 12);
    expect(y).toBeCloseTo(0, 12);
  });

  it('a flat, unrotated orbit places periapsis on scene +x', () => {
    const p = positionFromElements({ a: 10, e: 0.1, i: 0, om: 0, w: 0 }, 0);
    expect(p.x).toBeCloseTo(10 * (1 - 0.1), 10);
    expect(p.y).toBeCloseTo(0, 10); // no inclination -> no scene-y
    expect(p.z).toBeCloseTo(0, 10);
  });

  it('inclination lifts the orbit out of the scene plane', () => {
    const p = positionFromElements({ a: 10, e: 0, i: Math.PI / 2, om: 0, w: Math.PI / 2 }, 0);
    // periapsis at ω=90° with i=90° should have non-zero scene-y (out of plane)
    expect(Math.abs(p.y)).toBeGreaterThan(1);
  });
});
