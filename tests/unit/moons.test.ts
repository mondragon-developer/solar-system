import { describe, it, expect } from 'vitest';
import { MOONS_BY_PARENT } from '../../src/data/moons';
import { BODIES } from '../../src/data/bodies';

describe('MOONS_BY_PARENT dataset', () => {
  it('groups moons under 8 parent bodies', () => {
    expect(Object.keys(MOONS_BY_PARENT).sort()).toEqual(
      ['didymos', 'earth', 'jupiter', 'mars', 'neptune', 'pluto', 'saturn', 'uranus'].sort()
    );
  });

  it('every parent id refers to a real body in BODIES', () => {
    const bodyIds = new Set(BODIES.map((b) => b.id));
    for (const parent of Object.keys(MOONS_BY_PARENT)) {
      expect(bodyIds.has(parent)).toBe(true);
    }
  });

  it('Jupiter has the four Galilean moons in order of distance', () => {
    const names = MOONS_BY_PARENT.jupiter.map((m) => m.n);
    expect(names).toEqual(['Io', 'Europa', 'Ganymede', 'Callisto']);
    const dists = MOONS_BY_PARENT.jupiter.map((m) => m.dKm);
    const sorted = [...dists].sort((a, b) => a - b);
    expect(dists).toEqual(sorted);
  });

  it('Earth includes the Moon plus the ISS and JWST (artificial satellites)', () => {
    const earth = MOONS_BY_PARENT.earth;
    const byName = Object.fromEntries(earth.map((m) => [m.n, m]));
    expect(byName.Moon).toBeDefined();
    expect(byName.ISS?.model).toBe('iss');
    expect(byName.JWST?.model).toBe('jwst');
    expect(byName.JWST?.l2).toBe(true);
  });

  it('Triton (Neptune) is retrograde (negative period)', () => {
    const triton = MOONS_BY_PARENT.neptune.find((m) => m.n === 'Triton');
    expect(triton).toBeDefined();
    expect(triton!.p).toBeLessThan(0);
  });

  it('every moon has physical fields and a plausible orbit', () => {
    for (const [, moons] of Object.entries(MOONS_BY_PARENT)) {
      for (const m of moons) {
        expect(m.n).toBeTruthy();
        expect(m.rKm).toBeGreaterThan(0);
        expect(m.dKm).toBeGreaterThan(0);
        expect(m.p).not.toBe(0);
        expect(m.c).toBeGreaterThanOrEqual(0);
        expect(m.c).toBeLessThanOrEqual(0xffffff);
      }
    }
  });
});
