/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// HELIOS build configuration.
// - `public/` holds the externalized planet/moon textures, served at the site root.
// - Vitest runs the pure-logic unit suite (no DOM needed) from `tests/unit`.
export default defineConfig({
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    sourcemap: true,
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/unit/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      reportsDirectory: 'coverage',
      include: ['src/core/**', 'src/data/**'],
    },
  },
});
