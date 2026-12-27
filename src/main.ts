/**
 * HELIOS entry point.
 *
 * Import order matters:
 *  1. three-bootstrap  — publishes `window.THREE` (the engine depends on it).
 *  2. helios-engine    — the (currently monolithic) simulation; runs on import.
 *  3. data gateway     — optional persistence/telemetry; a no-op unless Supabase
 *                        env vars are configured. Kept off the critical path.
 */
import './three-bootstrap';
import './legacy/helios-engine.js';
import { initDataGateway } from './data/gateway';
import { initVenera } from './features/venera';

// Venera descent sequence: a button on Venus + an auto-offer at the surface.
initVenera();

// Fire-and-forget: never let an analytics/persistence hiccup affect the scene.
void initDataGateway().catch((err) => {
  console.warn('[helios] data gateway disabled:', err);
});
