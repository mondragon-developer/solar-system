/**
 * three.js bootstrap.
 *
 * The HELIOS engine (src/legacy/helios-engine.js) was authored against the
 * global `THREE` namespace provided by the r128 UMD build. Until that engine is
 * fully refactored into ES modules, we reproduce that contract by importing the
 * pinned npm build and publishing it on `window.THREE`.
 *
 * This module must be imported BEFORE the engine. ES modules evaluate in import
 * order, so importing this first guarantees `window.THREE` exists by the time
 * the engine's top-level code runs.
 */
import * as THREE from 'three';

window.THREE = THREE;

export { THREE };
