import { describe, it, expect } from 'vitest';
import {
  AU_IN_KM,
  SPEED_OF_LIGHT_KM_S,
  auToKm,
  kmToAu,
  degToRad,
  radToDeg,
  lightTravelSeconds,
  lightTravelSecondsAu,
  wrapRadians,
} from '../../src/core/units';

describe('units: distance', () => {
  it('auToKm uses the IAU astronomical unit', () => {
    expect(auToKm(1)).toBe(AU_IN_KM);
    expect(auToKm(0)).toBe(0);
  });

  it('kmToAu is the inverse of auToKm', () => {
    for (const au of [0.387, 1, 5.2, 30.1]) {
      expect(kmToAu(auToKm(au))).toBeCloseTo(au, 10);
    }
  });
});

describe('units: angles', () => {
  it('degToRad / radToDeg round-trip', () => {
    for (const deg of [0, 23.44, 90, 180, 359.9]) {
      expect(radToDeg(degToRad(deg))).toBeCloseTo(deg, 10);
    }
  });

  it('degToRad known values', () => {
    expect(degToRad(180)).toBeCloseTo(Math.PI, 12);
    expect(degToRad(90)).toBeCloseTo(Math.PI / 2, 12);
  });
});

describe('units: light travel', () => {
  it('light crosses 1 AU in ~499 seconds', () => {
    // Known physical value: ~499.0 s (8 min 19 s)
    expect(lightTravelSecondsAu(1)).toBeCloseTo(499.0, 1);
  });

  it('lightTravelSeconds uses c = 299792.458 km/s', () => {
    expect(lightTravelSeconds(SPEED_OF_LIGHT_KM_S)).toBeCloseTo(1, 12);
  });
});

describe('units: wrapRadians', () => {
  it('maps into [0, 2π)', () => {
    const twoPi = Math.PI * 2;
    expect(wrapRadians(0)).toBe(0);
    expect(wrapRadians(twoPi)).toBeCloseTo(0, 12);
    expect(wrapRadians(-Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(wrapRadians(3 * twoPi + 1)).toBeCloseTo(1, 12);
  });
});
