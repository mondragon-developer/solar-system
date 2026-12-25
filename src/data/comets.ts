/**
 * Static dataset: short- and long-period comets with cometary orbital elements.
 * Extracted verbatim from the production build.
 */
export interface Comet {
  id: string;
  name: string;
  /** Nucleus radius, km. */
  nucKm: number;
  /** Semi-major axis, AU. */
  a: number;
  e: number;
  i: number;
  om: number;
  /** Argument of perihelion, deg. */
  w: number;
  /** Orbital period, days. */
  P: number;
  /** Days since/until perihelion reference. */
  periIn: number;
  /** Year of next perihelion. */
  next: number;
  color: number;
}

export const COMETS = [{ id: "encke", name: "2P/Encke", nucKm: 2.4, a: 2.22, e: .848, i: 11.8, om: 334, w: 187, P: 1205, periIn: 240, next: 2027, color: 10135712 }, { id: "67p", name: "67P/Churyumov–Gerasimenko", nucKm: 2, a: 3.46, e: .641, i: 7, om: 50, w: 12, P: 2352, periIn: 660, next: 2028, color: 9407104 }, { id: "wirtanen", name: "46P/Wirtanen", nucKm: .6, a: 3.09, e: .658, i: 11.7, om: 82, w: 356, P: 1987, periIn: 1250, next: 2030, color: 10466216 }, { id: "hartley2", name: "103P/Hartley 2", nucKm: .8, a: 3.47, e: .694, i: 13.6, om: 219, w: 181, P: 2367, periIn: 1400, next: 2030, color: 9674906 }, { id: "tempeltuttle", name: "55P/Tempel–Tuttle", nucKm: 1.8, a: 10.33, e: .906, i: 162.5, om: 235, w: 172, P: 12127, periIn: 1780, next: 2031, color: 9085109 }, { id: "halley", name: "1P/Halley", nucKm: 5.5, a: 17.83, e: .967, i: 162.3, om: 59, w: 112, P: 27503, periIn: 12784, next: 2061, color: 9349048 }] satisfies Comet[];
