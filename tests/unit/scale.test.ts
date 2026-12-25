import { describe, it, expect } from 'vitest';
import {
  SCENE_UNITS_PER_KM,
  AU_IN_SCENE_UNITS,
  EXPECTED_AU_IN_SCENE_UNITS,
  kmToScene,
  sceneToKm,
  auToScene,
  sceneToAu,
} from '../../src/core/scale';

describe('scale: constants', () => {
  it('uses the engine convention 1 scene unit = 1000 km', () => {
    expect(SCENE_UNITS_PER_KM).toBe(0.001);
    expect(kmToScene(1000)).toBe(1);
  });

  it('AU-in-scene matches AU length × km→scene factor', () => {
    expect(AU_IN_SCENE_UNITS).toBeCloseTo(EXPECTED_AU_IN_SCENE_UNITS, 6);
    // and the exact historical engine value
    expect(AU_IN_SCENE_UNITS).toBe(149597.8707);
  });
});

describe('scale: conversions round-trip', () => {
  it('km <-> scene', () => {
    for (const km of [0, 1000, 6371, 1_221_870]) {
      expect(sceneToKm(kmToScene(km))).toBeCloseTo(km, 6);
    }
  });

  it('au <-> scene', () => {
    for (const au of [0, 1, 5.203, 39.48]) {
      expect(sceneToAu(auToScene(au))).toBeCloseTo(au, 10);
    }
    expect(auToScene(1)).toBe(AU_IN_SCENE_UNITS);
  });
});
