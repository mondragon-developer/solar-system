/**
 * Static dataset: Sun-orbiting bodies (planets, dwarf planets, major asteroids).
 * Extracted verbatim from the production build; the engine consumes this module.
 *
 * Units & conventions:
 *  - el: heliocentric Keplerian elements (deg, except e). e eccentricity,
 *    i inclination, om longitude of ascending node, vp longitude of perihelion,
 *    L0 mean longitude at epoch.
 *  - color/palette/bands: 24-bit RGB integers.  km: mean radius.  au: semi-major
 *    axis.  period: orbital period (days).  rot: sidereal rotation (hours; sign =
 *    retrograde).  tilt: axial tilt (deg).  temp: mean surface temp (°C).
 *  - relief/sea/features: used by the Level-2 surface-displacement renderer.
 */

export interface OrbitalElements {
  e: number;
  i: number;
  om: number;
  vp: number;
  L0: number;
}

export interface Palette {
  low: number;
  mid: number;
  high: number;
}

export interface Atmosphere {
  /** CSS colour of the atmospheric shell. */
  c: string;
  /** Shell height multiplier. */
  h: number;
  /** Power/falloff. */
  p: number;
  /** Intensity. */
  i: number;
}

export interface Spot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  c: string;
}

export interface Rings {
  innerKm: number;
  outerKm: number;
  color?: number;
  opacity?: number;
  ice?: number;
  iceColor?: number;
}

/** A resolvable surface feature (Himalayas, Olympus Mons, …). */
export interface SurfaceFeature {
  n: string;
  d: string;
  lat: number;
  lon: number;
}

export interface Body {
  id: string;
  name: string;
  type: string;
  el: OrbitalElements;
  color: number;
  /** Mean radius, km. */
  km: number;
  /** Semi-major axis, AU. */
  au: number;
  /** Orbital period, days. */
  period: number;
  /** Sidereal rotation, hours (negative = retrograde). */
  rot: number;
  /** Axial tilt, degrees. */
  tilt: number;
  moons: number;
  /** Surface gravity, m/s² (a few are strings like "~0"). */
  g: number | string;
  temp: number;
  mass: string;
  features: SurfaceFeature[];
  relief?: number;
  craters?: boolean;
  palette?: Palette;
  sea?: number;
  atmo?: Atmosphere;
  bands?: number[];
  caps?: boolean;
  earthMap?: boolean;
  clouds?: boolean;
  maria?: boolean;
  stretch?: number[];
  spots?: Spot[];
  hexPole?: boolean;
  rings?: Rings;
}

export const BODIES = [{ id: "mercury", el: { e: .20563, i: 7.005, om: 48.331, vp: 77.456, L0: 252.251 }, name: "Mercury", type: "TERRESTRIAL", color: 10260355, km: 2440, au: .387, period: 88, rot: 1407, tilt: .03, moons: 0, g: 3.7, temp: 167, mass: "3.30×10²³ kg", relief: 4.5, craters: true, palette: { low: 5064512, mid: 9405303, high: 14208962 }, sea: -.15, features: [{ n: "Caloris Basin", d: "1,550 km impact crater", lat: 30, lon: -165 }, { n: "Discovery Rupes", d: "650 km thrust scarp", lat: -56, lon: -38 }] }, { id: "venus", el: { e: .00677, i: 3.395, om: 76.68, vp: 131.564, L0: 181.98 }, name: "Venus", type: "TERRESTRIAL", color: 14267248, km: 6052, au: .723, period: 225, rot: -5832, tilt: 177, moons: 0, g: 8.87, temp: 464, mass: "4.87×10²⁴ kg", relief: 11, atmo: { c: "#e8c98a", h: 1.05, p: 2.6, i: .9 }, bands: [15126426, 14267248, 15786171, 13609315], palette: { low: 9068334, mid: 14267248, high: 15917240 }, sea: -.2, features: [{ n: "Maxwell Montes", d: "11 km highest peak", lat: 65, lon: 3 }, { n: "Maat Mons", d: "8 km shield volcano", lat: .5, lon: 194 }] }, { id: "earth", el: { e: .01671, i: 1e-4, om: -11.261, vp: 102.947, L0: 100.464 }, name: "Earth", type: "TERRESTRIAL", color: 3039134, km: 6371, au: 1, period: 365.25, rot: 24, tilt: 23.4, moons: 1, g: 9.81, temp: 15, mass: "5.97×10²⁴ kg", relief: 8.8, caps: true, earthMap: true, clouds: true, atmo: { c: "#6fb0ff", h: 1.045, p: 3, i: 1.15 }, palette: { low: 1194606, mid: 3046726, high: 15922679 }, sea: .02, features: [{ n: "Himalayas", d: "Everest 8,849 m", lat: 28, lon: 84 }, { n: "Nile River", d: "6,650 km, longest river", lat: 23, lon: 32 }, { n: "Mariana Trench", d: "−10,935 m deepest point", lat: 11, lon: 142 }, { n: "Amazon Basin", d: "5.5 M km² rainforest", lat: -3, lon: -60 }] }, { id: "mars", el: { e: .09339, i: 1.85, om: 49.559, vp: 336.041, L0: 355.447 }, name: "Mars", type: "TERRESTRIAL", color: 11882796, km: 3390, au: 1.524, period: 687, rot: 24.6, tilt: 25.2, moons: 2, g: 3.71, temp: -63, mass: "6.42×10²³ kg", relief: 22, caps: true, maria: true, atmo: { c: "#d99a7a", h: 1.035, p: 3.2, i: .5 }, palette: { low: 6170644, mid: 11882796, high: 15249548 }, sea: -.25, features: [{ n: "Olympus Mons", d: "21.9 km tallest volcano", lat: 18, lon: -134 }, { n: "Valles Marineris", d: "4,000 km canyon system", lat: -14, lon: -59 }, { n: "Hellas Planitia", d: "7 km deep impact basin", lat: -42, lon: 70 }] }, { id: "didymos", name: "Didymos", type: "NEAR-EARTH ASTEROID", color: 10130314, km: .39, au: 1.644, period: 770, rot: 2.26, tilt: 0, moons: 1, g: "~0", temp: -40, mass: "5.2×10¹¹ kg", el: { e: .384, i: 3.41, om: 73.2, vp: 32, L0: 150 }, relief: .06, craters: false, palette: { low: 4867647, mid: 9077882, high: 13157048 }, sea: -.35, features: [] }, { id: "jupiter", el: { e: .04839, i: 1.304, om: 100.474, vp: 14.728, L0: 34.397 }, name: "Jupiter", type: "GAS GIANT", color: 13150328, km: 69911, au: 5.203, period: 4333, rot: 9.9, tilt: 3.1, moons: 95, g: 24.79, temp: -110, mass: "1.90×10²⁷ kg", bands: [15260872, 12884586, 15787732, 10645578, 14271395, 9067066], stretch: [1, .935, 1], atmo: { c: "#d8b58a", h: 1.03, p: 3.2, i: .5 }, spots: [{ x: 330, y: 330, rx: 78, ry: 40, c: "#c0503a" }], features: [{ n: "Great Red Spot", d: "16,000 km anticyclone", lat: -22, lon: -90 }] }, { id: "saturn", el: { e: .05386, i: 2.486, om: 113.662, vp: 92.599, L0: 49.954 }, name: "Saturn", type: "GAS GIANT", color: 14205066, km: 58232, au: 9.537, period: 10759, rot: 10.7, tilt: 26.7, moons: 146, g: 10.44, temp: -140, mass: "5.68×10²⁶ kg", bands: [15787720, 14205066, 14930856, 12099184, 13350024, 10520664], stretch: [1, .902, 1], atmo: { c: "#e8d8a8", h: 1.03, p: 3.2, i: .45 }, hexPole: true, rings: { innerKm: 74500, outerKm: 140220 }, features: [{ n: "Hexagonal Storm", d: "North-pole jet stream", lat: 78, lon: 0 }] }, { id: "uranus", el: { e: .04726, i: .773, om: 74.017, vp: 170.954, L0: 313.238 }, name: "Uranus", type: "ICE GIANT", color: 10147030, km: 25362, au: 19.19, period: 30687, rot: -17.2, tilt: 97.8, moons: 28, g: 8.69, temp: -195, mass: "8.68×10²⁵ kg", bands: [10147030, 9094348, 11460832, 8830918], stretch: [1, .977, 1], atmo: { c: "#aee6e6", h: 1.035, p: 3, i: .5 }, rings: { innerKm: 41800, outerKm: 51150, color: 10465976, opacity: .45, ice: 1500, iceColor: 11452358 }, features: [] }, { id: "neptune", el: { e: .00859, i: 1.77, om: 131.784, vp: 44.965, L0: 304.88 }, name: "Neptune", type: "ICE GIANT", color: 4944093, km: 24622, au: 30.07, period: 60190, rot: 16.1, tilt: 28.3, moons: 16, g: 11.15, temp: -200, mass: "1.02×10²⁶ kg", bands: [4944093, 3824832, 7311080, 3100072], stretch: [1, .983, 1], atmo: { c: "#6f8ee8", h: 1.035, p: 3, i: .55 }, rings: { innerKm: 53200, outerKm: 62930, color: 8688832, opacity: .35, ice: 1100, iceColor: 10135756 }, spots: [{ x: 520, y: 300, rx: 60, ry: 34, c: "#22367a" }], features: [{ n: "Great Dark Spot", d: "Transient storm system", lat: -22, lon: 0 }] }, { id: "apophis", el: { e: .19144, i: 3.339, om: 203.96, vp: 330.64, L0: 204.71 }, name: "Apophis", type: "NEAR-EARTH ASTEROID", color: 10127990, km: .17, au: .9224, period: 323.6, rot: 30.6, tilt: 0, moons: 0, g: 12e-7, temp: -53, mass: "6.1×10¹⁰ kg", relief: 5, palette: { low: 4865844, mid: 10127990, high: 14208445 }, sea: 0, features: [] }, { id: "pluto", el: { e: .2488, i: 17.16, om: 110.303, vp: 224.07, L0: 238.93 }, name: "Pluto", type: "DWARF PLANET · KBO", color: 13215358, km: 1188, au: 39.48, period: 90560, rot: -153.3, tilt: 122.5, moons: 5, g: .62, temp: -229, mass: "1.31×10²² kg", relief: 3.5, maria: true, palette: { low: 6176556, mid: 13215358, high: 16050904 }, sea: -.3, features: [{ n: "Sputnik Planitia", d: "Nitrogen-ice heart, 1,000 km", lat: 25, lon: 175 }, { n: "Wright Mons", d: "150 km cryovolcano", lat: -21, lon: 173 }] }, { id: "haumea", el: { e: .195, i: 28.2, om: 122.1, vp: 1.1, L0: 219 }, name: "Haumea", type: "DWARF PLANET · KBO", color: 15264494, km: 816, au: 43.1, period: 103774, rot: 3.9, tilt: 28, moons: 2, g: .4, temp: -241, mass: "4.01×10²¹ kg", relief: 3, craters: false, stretch: [1.9, .9, 1], palette: { low: 10132128, mid: 15264494, high: 16777215 }, sea: -.3, features: [] }, { id: "quaoar", el: { e: .04, i: 8, om: 189, vp: 336, L0: 276 }, name: "Quaoar", type: "DWARF PLANET · KBO", color: 9071192, km: 555, au: 43.7, period: 105495, rot: 17.7, tilt: 14, moons: 1, g: .37, temp: -220, mass: "1.2×10²¹ kg", relief: 2, palette: { low: 4864562, mid: 9071192, high: 13151122 }, sea: -.3, features: [] }, { id: "makemake", el: { e: .161, i: 28.98, om: 79.4, vp: 14.2, L0: 180 }, name: "Makemake", type: "DWARF PLANET · KBO", color: 13208166, km: 715, au: 45.8, period: 111845, rot: 22.8, tilt: 29, moons: 1, g: .4, temp: -239, mass: "3.1×10²¹ kg", relief: 2, palette: { low: 8014390, mid: 13208166, high: 15255720 }, sea: -.3, features: [] }, { id: "eris", el: { e: .44, i: 44.04, om: 35.95, vp: 187.5, L0: 32.5 }, name: "Eris", type: "DWARF PLANET · SCATTERED DISC", color: 15132908, km: 1163, au: 67.8, period: 203830, rot: 378, tilt: 78, moons: 1, g: .82, temp: -231, mass: "1.66×10²² kg", relief: 2, palette: { low: 13027020, mid: 15132908, high: 16777215 }, sea: -.3, features: [] }] satisfies Body[];
