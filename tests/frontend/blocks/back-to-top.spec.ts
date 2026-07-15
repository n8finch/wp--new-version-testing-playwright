/**
 * Functional tests for the uw-back-to-top block.
 * Target page: /back-to-top/
 *
 * Selector source of truth verified 2026-07-15:
 *   - Link:  a.back-to-top-link[href="#main"]  (static anchor, no JS; 18 found on page)
 *
 * Behaviour: clicking the link navigates to #main and scrolls near the top of the page.
 * Uses expect.poll to absorb smooth-scroll animation settling.
 */

import { test, expect } from '@playwright/test';

const PAGE = '/back-to-top/';

test.describe('back-to-top block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const linkCount = await page.locator('a.back-to-top-link').count();
    expect(linkCount, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('link is visible with href="#main"', async ({ page }) => {
    const link = page.locator('a.back-to-top-link').first();
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '#main');
  });

  test('click scrolls to top and sets URL hash to #main', async ({ page }) => {
    // Scroll down so the back-to-top link is needed / visible on screen
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const link = page.locator('a.back-to-top-link').first();
    await link.scrollIntoViewIfNeeded();
    await link.click();

    // URL should now end with #main
    await expect(page).toHaveURL(/#main$/);

    // scrollY should settle near 0 (allow up to 200px for sticky headers / smooth-scroll)
    await expect
      .poll(
        () => page.evaluate(() => window.scrollY),
        {
          message: 'window.scrollY should settle near the top after clicking back-to-top',
          timeout: 5000,
          intervals: [100, 200, 300, 500],
        },
      )
      .toBeLessThan(200);
  });
});
