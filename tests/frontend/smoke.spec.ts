import { test, expect } from '@playwright/test';
import { readInventory } from '../../utils/inventory';
import { collectConsoleErrors, filterAllowed } from '../../utils/console-errors';
import { softAxeCheck } from '../../utils/a11y';

const inventory = readInventory();

for (const item of inventory.items) {
  test(`smoke: ${item.type} ${item.path}`, async ({ page }, testInfo) => {
    const errors = collectConsoleErrors(page);

    const response = await page.goto(item.path);
    expect(response?.status(), `Expected 200 for ${item.path}`).toBe(200);

    // Page title must be non-empty
    const title = await page.title();
    expect(title.trim(), `Expected non-empty <title> for ${item.path}`).not.toBe('');

    // First h1 must be visible
    await expect(page.locator('h1').first()).toBeVisible();

    // Theme landmarks
    await expect(page.locator('header#header')).toBeVisible();
    await expect(page.locator('footer#footer')).toBeVisible();
    await expect(page.locator('#main')).toBeAttached();

    // No unexpected console errors
    const unexpected = filterAllowed(errors);
    expect(unexpected, `Unexpected console errors on ${item.path}`).toEqual([]);

    // Soft a11y pass — annotates and reports, never fails. Runs last so a slow axe scan
    // cannot mask a real assertion failure above it.
    await softAxeCheck(page, testInfo, item.path);
  });
}
