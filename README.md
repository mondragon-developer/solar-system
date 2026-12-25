# HELIOS — Dual-Scale 3D Solar System

An interactive, dual-scale 3D solar system: orbit the planets, descend through
levels of detail to their surfaces, trace light and galactic drift in real time,
and read live orbital telemetry. Built with **three.js**, **TypeScript**, and
**Vite**.

> Live: https://solar-system-by-jm.netlify.app (current manual deploy) — a
> repo-connected deploy to the production domain is being set up.

---

## Project status

This repository was seeded from the shipped single-file production build and is
being brought up to a maintainable, testable, SOLID/KISS codebase **in phases**,
without regressing the look and feel.

- **Phase 1 — Foundations (current).** The 5.2 MB single-file build is split
  into a real project: externalized textures, separated CSS, the engine behind a
  module boundary, a Vite + TypeScript pipeline, a decoupled Supabase data layer,
  unit tests for the pure core, and an end-to-end smoke test.
- **Phase 2+ — Incremental SOLID refactor.** The engine
  (`src/legacy/helios-engine.js`) is still the minified build run through a
  formatter — variable names are mangled. It is being extracted subsystem by
  subsystem into typed modules under `src/`, each verified against a visual
  baseline so quality is preserved. See **Refactor roadmap** below.

---

## Architecture

```
index.html                 Thin HUD shell + Vite module entry
public/assets/textures/     61 externalized planet/moon maps & mission photos
src/
  main.ts                   Entry: bootstraps THREE, runs engine, inits data layer
  three-bootstrap.ts        Publishes window.THREE for the legacy engine
  styles.css                Extracted UI styles
  core/                     Pure, tested domain logic (units, colour, …)
  data/                     Ports-and-adapters persistence (Supabase | null)
  legacy/helios-engine.js   The current monolithic engine (being dismantled)
tests/
  unit/                     Vitest — pure logic, no DOM
  e2e/                      Playwright — boots the real scene in a browser
supabase/migrations/        SQL schema (visits, bookmarks)
```

**Rendering vs. state vs. DOM.** The WebGL scene, the simulation state, and the
HTML/CSS HUD overlay are kept as separate layers (the overlay never renders text
inside WebGL). **three.js is pinned to r128** — the exact version the build was
authored against — so the refactor cannot introduce API-drift regressions.

**Data layer (SOLID).** The app depends on the `DataGateway` interface, never on
Supabase directly (Dependency Inversion). When `VITE_SUPABASE_*` env vars are
absent, a `NullGateway` makes every call an inert no-op, so the visualization
runs fully with no backend.

---

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
```

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check then production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest unit suite (pure logic) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:e2e` | Playwright smoke/e2e (boots the scene) |

### Environment variables

All optional — see [`.env.example`](./.env.example). Without them persistence is
disabled. Only ever use the Supabase **anon** key in `VITE_*` vars (they ship in
the client bundle).

---

## Refactor roadmap (Phase 2+)

Each subsystem is extracted from `helios-engine.js` into its own typed module
with unit tests, verified against the visual baseline before the legacy
counterpart is removed:

1. ✅ **Data** — bodies, comets, spacecraft & moons extracted to typed modules
   (`src/data/bodies.ts`, `comets.ts`, `spacecraft.ts`, `moons.ts`), consumed by
   the engine.
2. ✅ **Core math** — `src/core/scale.ts` (dual-scale constants **and** the
   `TrueScale` / `VisualScale` / `MorphScale` modes — the full compressed-scale
   curve — migrated out of the engine) and `src/core/orbit.ts` (the Keplerian
   propagator: solver + `Orbit` class with `forPlanet`/`forComet`/`posAtDays`).
   The engine imports both and owns no scale or orbit math of its own.
3. **Scene** — renderer, camera rig, lighting → `src/scene/`
4. **Bodies** — body/moon/ring/belt factories → `src/bodies/`
5. **LOD** — level-of-detail + surface displacement → `src/lod/`
6. **UI** — dashboard, catalog, tours, markers → `src/ui/`

---

## Attributions (required — do not remove)

- Planet/moon maps: **NASA** & **USGS Astrogeology** (public domain),
  **Solar System Scope** textures (CC BY 4.0), **CelestiaProject**
- Mission photographs: **NASA / NASA-Chris Gunn / NASA-ESA-CSA-STScI**, served
  from **Wikimedia Commons**
- Physical/orbital data: **le-systeme-solaire.net** OpenData API
- Engine: **three.js r128** (MIT)
- © 2026 Jose R. Mondragon. Built in collaboration with Claude (Anthropic).
