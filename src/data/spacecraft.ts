/**
 * Static dataset: interstellar spacecraft (the Voyager probes) and their
 * heliocentric escape trajectories. Extracted verbatim from the production build.
 */
export interface Spacecraft {
  id: string;
  name: string;
  /** Heliocentric speed, km/s. */
  speedKms: number;
  launched: string;
  heading: string;
  /** Distance at epoch, AU. */
  d0: number;
  /** AU gained per year. */
  rate: number;
  /** Unit heading vector. */
  dir: { x: number; y: number; z: number };
}

export const SPACECRAFT = [{ id: "voyager1", name: "Voyager 1", speedKms: 17, launched: "1977", heading: "TOWARD OPHIUCHUS", d0: 168, rate: 3.57, dir: { x: -.212, y: .574, z: -.791 } }, { id: "voyager2", name: "Voyager 2", speedKms: 15.3, launched: "1977", heading: "TOWARD PAVO", d0: 140.5, rate: 3.16, dir: { x: .229, y: -.743, z: -.629 } }] satisfies Spacecraft[];
