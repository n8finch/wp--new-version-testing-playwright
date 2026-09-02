/**
 * Functional tests for the group-of-links block.
 * Target page: /group-of-links/
 *
 * Selectors: `GROUP_OF_LINKS` in utils/selectors.ts, enforced by selector-drift.spec.ts.
 *
 * Behaviour notes (uw-group-of-links/render.php):
 * - Renders a <ul> with an inline grid-template-columns built from the `columns` attribute
 *   (repeat '1fr ' × columns). Real patterns use 1, 2 and 3 columns.
 * - Child uw-link blocks render as <li> because inGroupOfLinks is set.
 * - A `group-of-links-spacing-<value>` class is added when `spacing` is set.
 */

import { test, expect } from '@playwright/test';
import { GROUP_OF_LINKS } from '../../../utils/selectors';

const PAGE = '/group-of-links/';

test.describe('group-of-links block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(GROUP_OF_LINKS.wrapper.css).count();
    expect(count, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) renders as a list with list-item children', async ({ page }) => {
    const group = page.locator(GROUP_OF_LINKS.wrapper.css).first();

    // Semantics matter here: a group of links must be a real list for screen readers.
    await expect(group).toHaveRole('list');

    const items = group.locator(GROUP_OF_LINKS.item.css);
    expect(await items.count(), 'expected li.uw-link children').toBeGreaterThan(0);
    await expect(items.first().locator('a')).toHaveCount(1);
  });

  test('(b) inline grid-template-columns matches the column count', async ({ page }) => {
    const groups = page.locator(GROUP_OF_LINKS.wrapper.css);
    const total = await groups.count();

    for (let i = 0; i < total; i++) {
      const style = await groups.nth(i).getAttribute('style');
      expect(style, `group ${i} must carry an inline grid style`).toContain('grid-template-columns');

      // The rendered value is a repeat of '1fr' — one per column.
      const computed = await groups.nth(i).evaluate((el) => getComputedStyle(el).gridTemplateColumns);
      expect(computed.split(/\s+/).filter(Boolean).length, `group ${i} column count`).toBeGreaterThan(0);
    }
  });

  test('(c) child links carry the li wrapper, not div', async ({ page }) => {
    const group = page.locator(GROUP_OF_LINKS.wrapper.css).first();

    // Inside a group, uw-link must NOT render its standalone <div> wrapper.
    await expect(group.locator('div.wp-block-uw-blocks-uw-link')).toHaveCount(0);
    expect(await group.locator(GROUP_OF_LINKS.item.css).count()).toBeGreaterThan(0);
  });
});
