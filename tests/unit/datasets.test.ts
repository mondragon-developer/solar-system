import { describe, it, expect } from 'vitest';
import { BODIES, type Body } from '../../src/data/bodies';
import { COMETS } from '../../src/data/comets';
import { SPACECRAFT } from '../../src/data/spacecraft';

describe('BODIES dataset', () => {
  it('contains the expected 15 bodies with unique ids', () => {
    expect(BODIES).toHaveLength(15);
    const ids = BODIES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('earth');
    expect(ids).toContain('eris');
  });

  it('every body has complete orbital elements and core physical fields', () => {
    for (const b of BODIES) {
      expect(b.id).toBeTruthy();
      expect(b.name).toBeTruthy();
      expect(b.type).toBeTruthy();
      for (const k of ['e', 'i', 'om', 'vp', 'L0'] as const) {
        expect(typeof b.el[k]).toBe('number');
        expect(Number.isFinite(b.el[k])).toBe(true);
      }
      expect(b.km).toBeGreaterThan(0);
      expect(b.au).toBeGreaterThan(0);
      expect(b.period).toBeGreaterThan(0);
      expect(Array.isArray(b.features)).toBe(true);
      expect(b.color).toBeGreaterThanOrEqual(0);
      expect(b.color).toBeLessThanOrEqual(0xffffff);
    }
  });

  it('Earth resolves the signature surface features (Himalayas, Nile, Mariana)', () => {
    const earth = BODIES.find((b) => b.id === 'earth') as Body;
    const names = earth.features.map((f) => f.n);
    expect(names).toEqual(
      expect.arrayContaining(['Himalayas', 'Nile River', 'Mariana Trench'])
    );
    for (const f of earth.features) {
      expect(f.lat).toBeGreaterThanOrEqual(-90);
      expect(f.lat).toBeLessThanOrEqual(90);
      expect(f.lon).toBeGreaterThanOrEqual(-180);
      expect(f.lon).toBeLessThanOrEqual(180);
    }
  });

  it('ringed giants declare ring geometry with inner < outer radius', () => {
    for (const id of ['saturn', 'uranus', 'neptune']) {
      const b = BODIES.find((x) => x.id === id) as Body;
      expect(b.rings).toBeDefined();
      expect(b.rings!.innerKm).toBeLessThan(b.rings!.outerKm);
    }
  });
});

describe('COMETS dataset', () => {
  it('contains 6 comets including Halley, with sane eccentricities', () => {
    expect(COMETS).toHaveLength(6);
    expect(COMETS.map((c) => c.id)).toContain('halley');
    for (const c of COMETS) {
      expect(c.e).toBeGreaterThan(0);
      expect(c.e).toBeLessThan(1); // bound (elliptical) orbits
      expect(c.a).toBeGreaterThan(0);
    }
  });
});

describe('SPACECRAFT dataset', () => {
  it('contains the two Voyager probes', () => {
    expect(SPACECRAFT.map((s) => s.id).sort()).toEqual(['voyager1', 'voyager2']);
    for (const s of SPACECRAFT) {
      expect(s.speedKms).toBeGreaterThan(0);
      const mag = Math.hypot(s.dir.x, s.dir.y, s.dir.z);
      expect(mag).toBeCloseTo(1, 1); // heading is ~unit vector
    }
  });
});
