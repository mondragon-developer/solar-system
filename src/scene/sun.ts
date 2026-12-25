/**
 * The Sun's true world position, shared as a three.js uniform value.
 *
 * Both the engine (which copies the Sun's current position into `.value` each
 * frame) and the lit materials (which read it to shade surfaces and atmospheres
 * from the real light direction) import this single object, so they stay in
 * sync without passing it through every call.
 */
import * as THREE from 'three';

export const SUN_POSITION: { value: THREE.Vector3 } = { value: new THREE.Vector3() };
