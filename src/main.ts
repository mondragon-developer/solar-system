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
import { initDart } from './features/dart';
import { initHuygens } from './features/huygens';
import { initApophis } from './features/apophis';
import { initNewHorizons } from './features/newhorizons';
import { initPerseverance } from './features/perseverance';
import { initParker } from './features/parker';
import { initApollo } from './features/apollo';
import { initCassini } from './features/cassini';
import { initVoyager } from './features/voyager';
import { initTour } from './features/tour';
import { initShareLink } from './features/sharelink';
import { initSizeCompare } from './features/sizecompare';
import { initEvents } from './features/events';
import { initRedSpot } from './features/redspot';
import { initSeasons } from './features/seasons';
import { initSolarStorm } from './features/solarstorm';
import { initLagrange } from './features/lagrange';
import { initIo } from './features/io';
import { initEnceladus } from './features/enceladus';
import { initExperiences } from './features/experiences';

// Mission animations: triggered by a button when the relevant body is focused.
initVenera(); // Venera descent to Venus
initDart(); // DART impact on Dimorphos
initHuygens(); // Huygens descent to Titan
initApophis(); // Apophis 2029 Earth flyby
initNewHorizons(); // New Horizons flyby of Pluto
initPerseverance(); // Perseverance sky-crane landing on Mars
initParker(); // Parker Solar Probe dive into the corona
initApollo(); // Apollo 11 Moon landing
initCassini(); // Cassini Grand Finale dive into Saturn
initVoyager(); // Voyager 1 Pale Blue Dot

// Guided narrated tour of the system.
initTour();

// Shareable deep links (URL hash <-> focused body).
initShareLink();

// Educational size comparator.
initSizeCompare();

// Cosmic events timeline.
initEvents();

// Jupiter's Great Red Spot.
initRedSpot();

// Seasons & axial tilt.
initSeasons();

// Solar storm (space weather).
initSolarStorm();

// Lagrange points.
initLagrange();

// Io volcanoes.
initIo();

// Enceladus geysers.
initEnceladus();

// Experiences hub (discovery menu).
initExperiences();

// Fire-and-forget: never let an analytics/persistence hiccup affect the scene.
void initDataGateway().catch((err) => {
  console.warn('[helios] data gateway disabled:', err);
});
