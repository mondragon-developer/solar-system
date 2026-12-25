/**
 * Astronomical unit conversions and physical constants.
 *
 * Pure, dependency-free functions — the first building block of the SOLID
 * refactor. The legacy engine carries its own inlined copies of these; as
 * subsystems are extracted (see README "Refactor roadmap") they will consume
 * this module instead, and the duplicated constants in the engine will be
 * deleted.
 */

/** One astronomical unit, in kilometres (IAU 2012 definition). */
export const AU_IN_KM = 149_597_870.7;

/** Speed of light in vacuum, in km/s. */
export const SPEED_OF_LIGHT_KM_S = 299_792.458;

/** Mean solar day, in seconds. */
export const SECONDS_PER_DAY = 86_400;

export const degToRad = (deg: number): number => (deg * Math.PI) / 180;
export const radToDeg = (rad: number): number => (rad * 180) / Math.PI;

export const auToKm = (au: number): number => au * AU_IN_KM;
export const kmToAu = (km: number): number => km / AU_IN_KM;

/** How many seconds light takes to travel a given distance in km. */
export const lightTravelSeconds = (km: number): number => km / SPEED_OF_LIGHT_KM_S;

/** How many seconds light takes to cross a distance given in AU. */
export const lightTravelSecondsAu = (au: number): number =>
  lightTravelSeconds(auToKm(au));

/**
 * Normalize an angle (radians) into the [0, 2π) range. Useful for orbital
 * mean-anomaly / longitude bookkeeping.
 */
export const wrapRadians = (rad: number): number => {
  const twoPi = Math.PI * 2;
  const r = rad % twoPi;
  return r < 0 ? r + twoPi : r;
};
