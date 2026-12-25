import { describe, it, expect } from 'vitest';
import {
  SCENE_UNITS_PER_KM,
  AU_IN_SCENE_UNITS,
  EXPECTED_AU_IN_SCENE_UNITS,
  kmToScene,
  sceneToKm,
  auToScene,
  sceneToAu,
  TrueScale,
  VisualScale,
  MorphScale,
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

describe('scale modes: TrueScale', () => {
  const m = new TrueScale();
  it('is 1:1 and renders radii at km × scene-factor', () => {
    expect(m.isTrue).toBe(true);
    expect(m.AU).toBe(AU_IN_SCENE_UNITS);
    expect(m.radius(6371)).toBeCloseTo(6371 * SCENE_UNITS_PER_KM, 12);
    expect(m.sunRadius()).toBe(696.34);
    expect(m.moonRadius(1737, 6371)).toBeCloseTo(1737 * SCENE_UNITS_PER_KM, 12);
    expect(m.moonDist(384400, 6371)).toBeCloseTo(384400 * SCENE_UNITS_PER_KM, 12);
  });
});

describe('scale modes: VisualScale', () => {
  const m = new VisualScale();
  it('compresses logarithmically with a floor and a tiny Sun', () => {
    expect(m.isTrue).toBe(false);
    expect(m.AU).toBe(38);
    expect(m.sunRadius()).toBe(6);
    // radius floor
    expect(m.radius(1)).toBe(0.25);
    // Mercury (2440 km) sits at the log pivot -> 0.8
    expect(m.radius(2440)).toBeCloseTo(0.8, 10);
    // bigger bodies are only modestly bigger (log compression): Jupiter is
    // ~28× Mercury's radius but renders only ~4× bigger.
    expect(m.radius(69911)).toBeLessThan(4);
    expect(m.radius(69911) / m.radius(2440)).toBeLessThan(5);
    expect(m.radius(69911)).toBeGreaterThan(m.radius(6371));
  });
});

describe('scale modes: MorphScale', () => {
  it('equals the endpoints at t=1 and t=0', () => {
    const t = new TrueScale();
    const v = new VisualScale();
    const at1 = new MorphScale(1);
    const at0 = new MorphScale(0);
    expect(at1.isTrue).toBe(true);
    expect(at1.radius(6371)).toBeCloseTo(t.radius(6371), 9);
    expect(at1.AU).toBeCloseTo(t.AU, 3);
    expect(at0.isTrue).toBe(false);
    expect(at0.radius(6371)).toBeCloseTo(v.radius(6371), 9);
    expect(at0.AU).toBeCloseTo(v.AU, 9);
  });

  it('blends geometrically (log-space) at t=0.5', () => {
    const t = new TrueScale();
    const v = new VisualScale();
    const half = new MorphScale(0.5);
    expect(half.AU).toBeCloseTo(Math.sqrt(t.AU * v.AU), 6);
    expect(half.radius(6371)).toBeCloseTo(Math.sqrt(t.radius(6371) * v.radius(6371)), 9);
    expect(half.label).toBe('MORPHING…');
  });
});
