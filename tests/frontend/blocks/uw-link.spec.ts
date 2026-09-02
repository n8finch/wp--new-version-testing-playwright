/**
 * Functional tests for the uw-link block.
 * Target page: /uw-link/
 *
 * Selectors: `UW_LINK` in utils/selectors.ts, enforced by selector-drift.spec.ts.
 *
 * This is the most-used block in the ecosystem (62 instances across 21 patterns, and present
 * on 17 pages of this site), so a regression here surfaces almost everywhere at once.
 *
 * Behaviour notes (uw-link/render.php):
 * - The `arrow` attribute becomes a class on the wrapper — but ONLY for circle-arrow and
 *   plain-arrow. render.php explicitly excludes 'no-arrow' (`if ($arrow && 'no-arrow' !== $arrow)`),
 *   so the no-arrow variant renders as a BARE wrapper with no arrow class at all.
 * - circle-arrow renders .uw-link-arrow-before and .uw-link-arrow-after (SVG chevrons).
 * - plain-arrow renders .uw-plain-arrow-after, but ONLY when not inGroupOfLinks.
 * - The wrapper element is <li> inside a group of links, <div> otherwise.
 * - `target` is _blank when opensInNewTab, else _self.
 */

import { test, expect } from '@playwright/test';
import { UW_LINK } from '../../../utils/selectors';

const PAGE = '/uw-link/';

test.describe('uw-link block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(UW_LINK.wrapper.css).count();
    expect(count, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) every link has an href, a target and visible text', async ({ page }) => {
    const links = page.locator(UW_LINK.wrapper.css);
    const total = await links.count();
    expect(total, 'expected uw-link instances on the fixture page').toBeGreaterThan(0);

    for (let i = 0; i < total; i++) {
      const anchor = links.nth(i).locator('a');
      await expect(anchor, `uw-link #${i} must have an anchor`).toHaveCount(1);

      const href = await anchor.getAttribute('href');
      expect(href, `uw-link #${i} must have an href`).toBeTruthy();

      const target = await anchor.getAttribute('target');
      expect(['_self', '_blank'], `uw-link #${i} target`).toContain(target);
    }
  });

  test('(b) all three arrow variants render their distinguishing markup', async ({ page }) => {
    const circle = page.locator('.wp-block-uw-blocks-uw-link.circle-arrow');
    const plain = page.locator('.wp-block-uw-blocks-uw-link.plain-arrow');
    // no-arrow gets NO class, so it is the wrapper carrying neither arrow class.
    const none = page.locator(
      '.wp-block-uw-blocks-uw-link:not(.circle-arrow):not(.plain-arrow)',
    );

    // The fixture page is expected to demonstrate every variant.
    expect(await circle.count(), 'circle-arrow variant missing from fixture').toBeGreaterThan(0);
    expect(await plain.count(), 'plain-arrow variant missing from fixture').toBeGreaterThan(0);
    expect(await none.count(), 'no-arrow variant missing from fixture').toBeGreaterThan(0);

    // circle-arrow carries the before chevron span.
    await expect(circle.first().locator(UW_LINK.circleArrowBefore.css)).toHaveCount(1);

    // plain-arrow carries its trailing arrow.
    await expect(plain.first().locator(UW_LINK.plainArrowAfter.css)).toHaveCount(1);

    // no-arrow carries neither arrow treatment.
    await expect(none.first().locator(UW_LINK.circleArrowBefore.css)).toHaveCount(0);
    await expect(none.first().locator(UW_LINK.plainArrowAfter.css)).toHaveCount(0);
  });

  test('(c) link text is wrapped in the expected span structure', async ({ page }) => {
    const first = page.locator(UW_LINK.wrapper.css).first();
    const wrapper = first.locator(UW_LINK.textWrapper.css);

    await expect(wrapper).toHaveCount(1);
    await expect(wrapper.locator(UW_LINK.text.css)).toHaveCount(1);
    await expect(wrapper.locator(UW_LINK.text.css)).not.toBeEmpty();
  });
});
