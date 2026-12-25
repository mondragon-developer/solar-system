import { describe, it, expect } from 'vitest';
import { intToHex, hexToInt } from '../../src/core/color';

describe('color: intToHex', () => {
  it('formats 24-bit integers as #rrggbb', () => {
    expect(intToHex(0xffb454)).toBe('#ffb454');
    expect(intToHex(0x000000)).toBe('#000000');
    expect(intToHex(0xffffff)).toBe('#ffffff');
  });

  it('zero-pads low values', () => {
    expect(intToHex(0x0000ff)).toBe('#0000ff');
    expect(intToHex(15)).toBe('#00000f');
  });
});

describe('color: hexToInt', () => {
  it('parses #rrggbb', () => {
    expect(hexToInt('#ffb454')).toBe(0xffb454);
    expect(hexToInt('ffffff')).toBe(0xffffff);
  });

  it('expands #rgb shorthand', () => {
    expect(hexToInt('#0f0')).toBe(0x00ff00);
  });

  it('round-trips with intToHex', () => {
    for (const n of [0x000000, 0x123456, 0xabcdef, 0xffffff]) {
      expect(hexToInt(intToHex(n))).toBe(n);
    }
  });
});
