// Ambient declarations bridging the legacy engine's global contract.
import type * as THREE_NS from 'three';

declare global {
  interface Window {
    /** Published by src/three-bootstrap.ts so the legacy engine can use THREE.* */
    THREE: typeof THREE_NS;
    /** Kiosk mode flag set by the engine (?kiosk in the URL). */
    KIOSK: boolean;
    /** Reduced-motion flag set by the engine from prefers-reduced-motion. */
    REDUCED: boolean;
  }
}

export {};
