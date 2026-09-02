/**
 * Functional tests for uw-embed-blocks — all seven providers.
 * Target page: /embed-block/
 *
 * Selectors: `EMBEDS` in utils/selectors.ts. NOT drift-checked — different plugin, and these
 * are not conventional blocks anyway (see below).
 *
 * IMPORTANT — these are not standalone blocks. uw-embed-blocks registers:
 *   1. `core/embed` block VARIATIONS (src/<name>/index.js -> registerBlockVariation), which only
 *      affect the editor inserter and URL pattern matching; and
 *   2. server-side oEmbed providers (includes/<name>.php -> UWCustomEmbed::register).
 *
 * So on the frontend they render as core embed markup — `figure.wp-block-embed` — never as a
 * `wp-block-uw-embed-blocks-*` wrapper.
 *
 * The provider CLASS is not a reliable discriminator: six of the seven render under the generic
 * `is-provider-embed-handler` slug, and only Kaltura gets its own
 * (`is-provider-uw-madison-kaltura-mediaspace`). The reliable signal is the iframe src host,
 * which is what UWCustomEmbed::register matched on in the first place.
 */

import { test, expect } from '@playwright/test';
import { EMBEDS } from '../../../utils/selectors';

const PAGE = '/embed-block/';

/** Provider -> host substring its iframe src must contain. */
const PROVIDERS: Array<[string, RegExp]> = [
  ['ArcGIS', /arcgis\.com/i],
  ['Box', /box\.com/i],
  ['Google file', /(docs|drive|calendar|www)\.google\.com/i],
  ['Kaltura', /kaltura\.com/i],
  ['Qualtrics', /qualtrics\.com/i],
  ['REDCap', /redcap\.wisc\.edu/i],
  ['Tableau', /viz\.wisc\.edu/i],
];

test.describe('uw-embed-blocks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(EMBEDS.figure.css).count();
    expect(count, 'no embeds found — uw-embed-blocks may be deactivated').toBeGreaterThan(0);
  });

  test('(a) every embed renders core figure markup with a provider class', async ({ page }) => {
    const figures = page.locator(EMBEDS.figure.css);
    const total = await figures.count();
    expect(total, 'expected embed figures on the fixture page').toBeGreaterThan(0);

    for (let i = 0; i < total; i++) {
      const cls = await figures.nth(i).getAttribute('class');
      expect(cls, `embed ${i} must declare a provider`).toMatch(/is-provider-/);
      await expect(figures.nth(i).locator(EMBEDS.wrapper.css), `embed ${i} wrapper`).toHaveCount(1);
    }
  });

  for (const [provider, hostPattern] of PROVIDERS) {
    test(`(b) ${provider} provider resolves to an iframe`, async ({ page }) => {
      const srcs = await page
        .locator(`${EMBEDS.figure.css} iframe`)
        .evaluateAll((frames) => frames.map((f) => f.getAttribute('src') ?? ''));

      const matching = srcs.filter((src) => hostPattern.test(src));
      expect(
        matching.length,
        `No ${provider} embed found. The UWCustomEmbed provider registration for this service ` +
          `may have stopped matching, or the fixture content changed.`,
      ).toBeGreaterThan(0);
    });
  }

  test('(c) Kaltura keeps its dedicated provider slug and an accessible title', async ({ page }) => {
    const kaltura = page.locator(EMBEDS.kaltura.css);
    expect(
      await kaltura.count(),
      'Kaltura embed missing its dedicated is-provider- slug',
    ).toBeGreaterThan(0);

    const iframe = kaltura.first().locator('iframe');
    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute('src', /kaltura/i);

    const title = await iframe.getAttribute('title');
    expect(title, 'Kaltura iframe must have a title for screen readers').toBeTruthy();
  });

  test('(d) responsive aspect-ratio wrapper is applied to video embeds', async ({ page }) => {
    const cls = await page.locator(EMBEDS.kaltura.css).first().getAttribute('class');

    // The variations register with responsive: true, which core turns into these classes.
    expect(cls, 'expected core responsive embed classes').toMatch(/wp-embed-aspect-/);
    expect(cls).toMatch(/wp-has-aspect-ratio/);
  });
});
