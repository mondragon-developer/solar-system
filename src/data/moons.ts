/**
 * Static dataset: natural satellites (and two human-made "moons": the ISS and
 * JWST, which the engine renders as Earth-orbiting bodies). Keyed by parent id.
 * Extracted verbatim from the production build.
 */
import type { SurfaceFeature } from './bodies';

export interface Moon {
  n: string;
  /** Radius, km. */
  rKm: number;
  /** Distance from the parent, km. */
  dKm: number;
  /** Orbital period, days (negative = retrograde). */
  p: number;
  /** Base colour, 24-bit RGB. */
  c: number;
  relief?: number;
  maria?: boolean;
  craters?: boolean;
  features?: SurfaceFeature[];
  /** Procedural model id for artificial satellites ("iss" | "jwst"). */
  model?: string;
  /** Overrides the generic "MOON" dashboard label. */
  type?: string;
  /** Rendered at the Sun–Earth L2 point instead of a circular orbit. */
  l2?: boolean;
  /** Halo-orbit radius at L2, km. */
  haloKm?: number;
}

/** Moons grouped by their parent body's id (e.g. "jupiter"). */
export const MOONS_BY_PARENT = { earth: [{ n: "Moon", rKm: 1737, dKm: 384400, p: 27.3, c: 12105912, relief: 10.8, maria: true, features: [{ n: "Mare Tranquillitatis", d: "Apollo 11 landing site", lat: 8, lon: 31 }, { n: "Tycho", d: "85 km ray crater", lat: -43, lon: -11 }, { n: "South Pole–Aitken", d: "2,500 km far-side basin", lat: -53, lon: -169 }] }, { n: "ISS", rKm: .055, dKm: 6791, p: .0645, c: 14212578, model: "iss", type: "SPACE STATION · CREWED", features: [] }, { n: "JWST", rKm: .0106, dKm: 15e5, p: 182, c: 14201434, model: "jwst", l2: true, haloKm: 5e5, type: "SPACE TELESCOPE · SUN–EARTH L2", features: [] }], mars: [{ n: "Phobos", rKm: 11, dKm: 9376, p: .32, c: 9075306, relief: 1.5 }, { n: "Deimos", rKm: 6, dKm: 23463, p: 1.26, c: 10128765, relief: 1 }], didymos: [{ n: "Dimorphos", rKm: .085, dKm: 1.19, p: .474, c: 10130314, relief: .03, features: [] }], jupiter: [{ n: "Io", rKm: 1821, dKm: 421700, p: 1.77, c: 14205024, relief: 17, craters: false, features: [{ n: "Loki Patera", d: "200 km lava lake", lat: 13, lon: 51 }] }, { n: "Europa", rKm: 1560, dKm: 671034, p: 3.55, c: 13616304, relief: 1, craters: false, features: [{ n: "Conamara Chaos", d: "Broken ice-raft terrain", lat: 10, lon: -87 }] }, { n: "Ganymede", rKm: 2634, dKm: 1070412, p: 7.15, c: 10129280, relief: 2 }, { n: "Callisto", rKm: 2410, dKm: 1882709, p: 16.7, c: 7300440, relief: 2 }], saturn: [{ n: "Mimas", rKm: 198, dKm: 185539, p: .94, c: 12170926, relief: 6, features: [{ n: "Herschel", d: "130 km crater, ⅓ of Mimas' width", lat: -2, lon: -112 }] }, { n: "Enceladus", rKm: 252, dKm: 237948, p: 1.37, c: 15265007, relief: 1, craters: false, features: [{ n: "Tiger Stripes", d: "South-polar water geysers", lat: -80, lon: 0 }] }, { n: "Tethys", rKm: 531, dKm: 294619, p: 1.89, c: 13619924, relief: 3 }, { n: "Dione", rKm: 561, dKm: 377396, p: 2.74, c: 12895944, relief: 3 }, { n: "Rhea", rKm: 763, dKm: 527108, p: 4.52, c: 12106942, relief: 4 }, { n: "Titan", rKm: 2575, dKm: 1221870, p: 15.9, c: 13674592, relief: 2, craters: false, features: [{ n: "Kraken Mare", d: "Liquid-methane sea", lat: 68, lon: -40 }] }, { n: "Iapetus", rKm: 734, dKm: 3560820, p: 79.3, c: 9274744, relief: 13, features: [{ n: "Equatorial Ridge", d: "20 km high walnut ridge", lat: 0, lon: 90 }] }], uranus: [{ n: "Miranda", rKm: 236, dKm: 129390, p: 1.41, c: 11121336, relief: 12, features: [{ n: "Verona Rupes", d: "~10 km cliff, tallest known", lat: -18, lon: -20 }] }, { n: "Ariel", rKm: 579, dKm: 191020, p: 2.52, c: 11976386, relief: 3 }, { n: "Umbriel", rKm: 585, dKm: 266300, p: 4.14, c: 7171954, relief: 3 }, { n: "Titania", rKm: 788, dKm: 435910, p: 8.71, c: 10462376, relief: 3 }, { n: "Oberon", rKm: 761, dKm: 583520, p: 13.46, c: 9408660, relief: 4 }], pluto: [{ n: "Charon", rKm: 606, dKm: 19591, p: 6.39, c: 11050130, relief: 6, features: [{ n: "Mordor Macula", d: "Dark red polar cap", lat: 80, lon: 0 }] }], neptune: [{ n: "Triton", rKm: 1353, dKm: 354759, p: -5.88, c: 14010818, relief: 1, craters: false, features: [{ n: "South Polar Cap", d: "Nitrogen-ice geysers", lat: -75, lon: 0 }] }, { n: "Proteus", rKm: 210, dKm: 117647, p: 1.12, c: 7631212, relief: 8 }] } satisfies Record<string, Moon[]>;
