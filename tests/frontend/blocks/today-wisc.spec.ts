/**
 * Functional tests for the uw-today-wisc block.
 * Target page: /today-wisc-edu/
 *
 * Selectors: `TODAY_WISC` in utils/selectors.ts, enforced by selector-drift.spec.ts.
 *
 * ⚠️ This block renders from a SERVER-SIDE fetch to https://events.wisc.edu, cached in a
 * 30-minute WordPress transient. When that fetch fails the block renders an empty wrapper
 * rather than erroring. These tests therefore:
 *   - assert the wrapper always renders (that part is ours), and
 *   - SKIP the content assertions when the upstream feed returned nothing, rather than
 *     failing the suite over a third-party outage.
 *
 * Event text and dates are deliberately not asserted — they change constantly upstream.
 */

import { test, expect } from '@playwright/test';
import { TODAY_WISC } from '../../../utils/selectors';

const PAGE = '/today-wisc-edu/';

test.describe('uw-today-wisc block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(TODAY_WISC.wrapper.css).count();
    expect(count, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) wrapper renders even when the upstream feed is empty', async ({ page }) => {
    await expect(page.locator(TODAY_WISC.wrapper.css).first()).toBeAttached();
  });

  test('(b) events group under month headings with an accessible list', async ({ page }) => {
    const block = page.locator(TODAY_WISC.wrapper.css).first();
    const months = block.locator(TODAY_WISC.month.css);

    test.skip(
      (await months.count()) === 0,
      'events.wisc.edu returned no events — skipping content assertions rather than failing on a third-party outage.',
    );

    // Each month heading owns a list, wired by aria-labelledby -> heading id.
    const heading = months.first();
    const headingId = await heading.getAttribute('id');
    expect(headingId, 'month heading must have an id for aria-labelledby').toBeTruthy();

    const list = block.locator(`ul.uw-events[aria-labelledby="${headingId}"]`);
    await expect(list).toHaveCount(1);
    await expect(list).toHaveRole('list');
  });

  test('(c) each event has a date and a titled link', async ({ page }) => {
    const block = page.locator(TODAY_WISC.wrapper.css).first();
    const items = block.locator(TODAY_WISC.item.css);

    test.skip(
      (await items.count()) === 0,
      'events.wisc.edu returned no events — skipping content assertions.',
    );

    const first = items.first();
    await expect(first.locator(TODAY_WISC.date.css)).not.toBeEmpty();

    const link = first.locator(TODAY_WISC.title.css).locator('a');
    await expect(link).toHaveAttribute('href', /events\.wisc\.edu/);
    await expect(link).not.toBeEmpty();
  });
});
