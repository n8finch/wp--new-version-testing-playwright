/**
 * Functional tests for the uw-quote block.
 * Target page: /uw-quote/
 *
 * Selectors: `QUOTE` in utils/selectors.ts, enforced by selector-drift.spec.ts.
 *
 * Behaviour notes (uw-quote/render.php):
 * - Two block styles: is-style-pullquote and is-style-blockquote. Both are present on the
 *   fixture page, along with a default (unstyled) variant.
 * - The decorative quote-mark SVG renders for pullquote AND for the default case, but NOT
 *   for blockquote — the condition is `hasPullQuoteStyle || !hasBlockQuoteStyle`.
 * - Font size is forced by style: 1.5rem for pullquote/default, 1.125rem for blockquote.
 * - <cite> renders only when includeCitation is true.
 */

import { test, expect } from '@playwright/test';
import { QUOTE } from '../../../utils/selectors';

const PAGE = '/uw-quote/';

test.describe('uw-quote block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(QUOTE.wrapper.css).count();
    expect(count, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) every quote renders a blockquote element', async ({ page }) => {
    const quotes = page.locator(QUOTE.wrapper.css);
    const total = await quotes.count();

    for (let i = 0; i < total; i++) {
      await expect(quotes.nth(i).locator(QUOTE.blockquote.css), `quote ${i}`).toHaveCount(1);
    }
  });

  test('(b) both block styles are present on the fixture page', async ({ page }) => {
    expect(await page.locator(QUOTE.pullquote.css).count(), 'pullquote style').toBeGreaterThan(0);
    expect(await page.locator(QUOTE.blockquoteStyle.css).count(), 'blockquote style').toBeGreaterThan(0);
  });

  test('(c) quote icon renders for pullquote but not for blockquote', async ({ page }) => {
    await expect(page.locator(QUOTE.pullquote.css).first().locator(QUOTE.icon.css)).toHaveCount(1);
    await expect(page.locator(QUOTE.blockquoteStyle.css).first().locator(QUOTE.icon.css)).toHaveCount(0);
  });

  test('(d) forced font size differs between the two styles', async ({ page }) => {
    const pull = await page.locator(QUOTE.pullquote.css).first().getAttribute('style');
    const block = await page.locator(QUOTE.blockquoteStyle.css).first().getAttribute('style');

    expect(pull, 'pullquote font-size').toContain('1.5rem');
    expect(block, 'blockquote font-size').toContain('1.125rem');
  });

  test('(e) citation renders inside the bottom container when present', async ({ page }) => {
    const withCite = page.locator(QUOTE.wrapper.css).filter({ has: page.locator(QUOTE.citation.css) });
    expect(await withCite.count(), 'expected at least one cited quote').toBeGreaterThan(0);

    const cite = withCite.first().locator(QUOTE.bottom.css).locator(QUOTE.citation.css);
    await expect(cite).toHaveCount(1);
    await expect(cite).not.toBeEmpty();
  });
});
