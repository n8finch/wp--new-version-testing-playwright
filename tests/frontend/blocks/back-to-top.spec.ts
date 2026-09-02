/**
 * Functional tests for the uw-back-to-top block.
 * Target page: /back-to-top/
 *
 * Selectors: `BACK_TO_TOP` in utils/selectors.ts, enforced against the plugin source by
 * tests/frontend/selector-drift.spec.ts. Do not inline selector strings here.
 *
 * Behaviour notes: a static anchor to #main — this block has no view.js and no Interactivity
 * API involvement. 18 instances on the fixture page.
 *
 * Behaviour: clicking the link navigates to #main and scrolls near the top of the page.
 * Uses expect.poll to absorb smooth-scroll animation settling.
 */

import { test, expect } from '@playwright/test';
import { BACK_TO_TOP } from '../../../utils/selectors';

const PAGE = '/back-to-top/';

test.describe('back-to-top block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const linkCount = await page.locator(BACK_TO_TOP.link.css).count();
    expect(linkCount, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('link is visible with href="#main"', async ({ page }) => {
    const link = page.locator(BACK_TO_TOP.link.css).first();
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '#main');
  });

  test('click scrolls to top and sets URL hash to #main', async ({ page }) => {
    // Scroll down so the back-to-top link is needed / visible on screen
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const link = page.locator(BACK_TO_TOP.link.css).first();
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
