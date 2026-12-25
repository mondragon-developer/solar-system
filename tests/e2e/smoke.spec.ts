import { test, expect } from '@playwright/test';

/**
 * Smoke test: the scene boots, WebGL initializes, and the HUD is wired up.
 * Deliberately independent of external network (le-systeme-solaire API,
 * Wikimedia photos) so it passes in locked-down CI — it asserts the engine
 * runs and renders geometry, not that remote assets loaded.
 */
test('HELIOS boots and renders', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');

  // Canvas exists and has real pixel dimensions.
  const canvas = page.locator('#gl');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box && box.width).toBeGreaterThan(100);

  // WebGL context actually created.
  const hasWebGL = await page.evaluate(() => {
    const c = document.getElementById('gl') as HTMLCanvasElement | null;
    if (!c) return false;
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  });
  expect(hasWebGL).toBe(true);

  // The engine populates the body navigation (one entry per planet). Give it a
  // moment to build the scene graph.
  await expect
    .poll(async () => page.locator('#planets button, #planets a, #planets [data-id]').count(), {
      timeout: 15_000,
    })
    .toBeGreaterThan(0);

  // No uncaught script errors.
  expect(errors, `page errors: ${errors.join(' | ')}`).toHaveLength(0);

  // The loading overlay should not be stuck in an error state.
  const loadingText = (await page.locator('#loading').textContent())?.trim() ?? '';
  expect(loadingText.startsWith('ERROR')).toBe(false);
});

test('core HUD controls are present', async ({ page }) => {
  await page.goto('/');
  for (const id of ['#scale-toggle', '#lang-toggle', '#timebox', '#reset', '#browse-toggle']) {
    await expect(page.locator(id)).toBeAttached();
  }
});
