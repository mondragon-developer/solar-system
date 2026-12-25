/**
 * Colour helpers.
 *
 * The planet dataset stores base colours as 24-bit integers (e.g. 0xffb454).
 * These helpers convert between that representation and CSS hex strings.
 * Pure and dependency-free.
 */

/** Convert a 24-bit integer colour to a `#rrggbb` string. */
export const intToHex = (value: number): string => {
  const clamped = (value >>> 0) & 0xffffff;
  return '#' + clamped.toString(16).padStart(6, '0');
};

/** Parse a `#rrggbb` (or `#rgb`) string into a 24-bit integer. */
export const hexToInt = (hex: string): number => {
  const h = hex.replace(/^#/, '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  return parseInt(full, 16) & 0xffffff;
};
