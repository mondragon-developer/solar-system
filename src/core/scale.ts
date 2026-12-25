/**
 * Dual-scale mapping between physical distances and HELIOS scene units.
 *
 * The simulation's TRUE (1:1) mode uses a fixed convention:
 *   **1 scene unit = 1000 km.**
 * So a distance in km maps to scene units by ×0.001, and one astronomical unit
 * is 149 597.8707 scene units. These two constants are exactly the engine's
 * historical `A` (km→scene factor) and `i`/`E` (AU in scene units); the engine
 * now imports them from here so the scale convention lives in one typed, tested
 * place.
 *
 * (The COMPRESSED/visual mode — which squeezes the outer system so the inner
 * planets stay visible next to the Kuiper belt — is still owned by the engine's
 * scale controller and will migrate onto this module next.)
 */
import { AU_IN_KM } from './units';

/** Scene units per kilometre (1 unit = 1000 km). Engine constant `A`. */
export const SCENE_UNITS_PER_KM = 0.001;

/** One astronomical unit expressed in scene units. Engine constant `i`/`E`. */
export const AU_IN_SCENE_UNITS = 149597.8707;

/** Kilometres represented by one scene unit (inverse of SCENE_UNITS_PER_KM). */
export const KM_PER_SCENE_UNIT = 1 / SCENE_UNITS_PER_KM;

export const kmToScene = (km: number): number => km * SCENE_UNITS_PER_KM;
export const sceneToKm = (units: number): number => units * KM_PER_SCENE_UNIT;
export const auToScene = (au: number): number => au * AU_IN_SCENE_UNITS;
export const sceneToAu = (units: number): number => units / AU_IN_SCENE_UNITS;

/**
 * Internal consistency: the AU-in-scene constant must equal the AU length in km
 * scaled by the km→scene factor. Exposed so a unit test can pin it.
 */
export const EXPECTED_AU_IN_SCENE_UNITS = AU_IN_KM * SCENE_UNITS_PER_KM;
