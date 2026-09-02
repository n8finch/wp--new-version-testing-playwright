/**
 * Functional tests for the uw-events-list block (uw-events-gutenberg plugin).
 * Target page: /uw-events-list/
 *
 * Selectors: `EVENTS_LIST` in utils/selectors.ts. NOT drift-checked — PLUGIN_PATH points at
 * uw-theme-blocks only; covering sibling plugins needs per-plugin paths in plugin-source.ts.
 *
 * Events come from the site's own uw_event custom post type, so unlike uw-today-wisc this
 * block does not depend on a third-party fetch and its assertions are stable.
 */

import { test, expect } from '@playwright/test';
import { EVENTS_LIST } from '../../../utils/selectors';

const PAGE = '/uw-events-list/';

test.describe('uw-events-list block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(EVENTS_LIST.wrapper.css).count();
    expect(count, 'uw-events-gutenberg plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) renders a list of events with titles linking to event pages', async ({ page }) => {
    const list = page.locator(EVENTS_LIST.wrapper.css).first().locator(EVENTS_LIST.list.css);
    await expect(list).toHaveRole('list');

    const items = list.locator(EVENTS_LIST.item.css);
    expect(await items.count(), 'expected at least one event').toBeGreaterThan(0);

    const title = items.first().locator(EVENTS_LIST.title.css);
    await expect(title).toBeVisible();
    await expect(title).toHaveAttribute('href', /\/event\//);
  });

  test('(b) each event exposes a machine-readable datetime', async ({ page }) => {
    const items = page.locator(EVENTS_LIST.wrapper.css).first().locator(EVENTS_LIST.item.css);
    const total = Math.min(await items.count(), 5);

    for (let i = 0; i < total; i++) {
      const time = items.nth(i).locator(EVENTS_LIST.time.css).first();
      await expect(time, `event ${i} <time>`).toHaveCount(1);
      const dt = await time.getAttribute('datetime');
      expect(dt, `event ${i} datetime must be ISO-ish`).toMatch(/^\d{4}-\d{2}-\d{2}/);
    }
  });

  test('(c) date badge shows month and day', async ({ page }) => {
    const first = page.locator(EVENTS_LIST.wrapper.css).first().locator(EVENTS_LIST.item.css).first();
    const date = first.locator(EVENTS_LIST.date.css);
    await expect(date).toBeVisible();
    await expect(date).not.toBeEmpty();
  });
});
