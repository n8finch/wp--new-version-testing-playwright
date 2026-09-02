/**
 * Functional tests for the uw-events block (uw-events-gutenberg plugin).
 * Target pages: /event/* single event pages.
 *
 * Selectors: `EVENT_DETAILS` in utils/selectors.ts. NOT drift-checked — different plugin.
 *
 * ⚠️ Like uw-profile-details, this is a MARKER block: render.php emits only
 *     <!-- Content from the UW Events Block -->
 * and the single-event template renders the visible details around it. Assertions therefore
 * target the marker plus the template output, not a block wrapper class.
 */

import { test, expect } from '@playwright/test';
import { EVENT_DETAILS } from '../../../utils/selectors';

const EVENT = '/event/wiscweb-lunch-and-learn-april/';

test.describe('uw-events block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(EVENT);
  });

  test('(a) marker comment is emitted on the single event page', async ({ page }) => {
    const html = await page.content();
    expect(html, 'single event page is missing the uw-events block marker').toContain(
      EVENT_DETAILS.marker,
    );
  });

  test('(b) event details render with a machine-readable time', async ({ page }) => {
    const details = page.locator(EVENT_DETAILS.details.css).first();
    await expect(details).toBeVisible();

    const time = details.locator(EVENT_DETAILS.time.css).first();
    await expect(time).toHaveCount(1);

    const dt = await time.getAttribute('datetime');
    expect(dt, 'event <time> must carry an ISO datetime').toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
    await expect(time).not.toBeEmpty();
  });

  test('(c) event heading is present and non-empty', async ({ page }) => {
    const heading = page.getByRole('heading', { level: 1 }).first();
    await expect(heading).toBeVisible();
    await expect(heading).not.toBeEmpty();
  });

  test('(d) event category footer links back to the archive', async ({ page }) => {
    const footer = page.locator(EVENT_DETAILS.footer.css).first();
    await expect(footer).toBeVisible();

    const catLink = footer.locator('a[rel="tag"]').first();
    await expect(catLink).toHaveAttribute('href', /\/events\/category\//);
  });
});
