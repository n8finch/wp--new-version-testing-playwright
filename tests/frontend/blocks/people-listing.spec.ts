/**
 * Functional tests for the uw-people-listing block (uw-people plugin).
 * Target pages: /uw-people-listing/ plus five colour variants.
 *
 * Selectors: `PEOPLE_LISTING` in utils/selectors.ts. NOT drift-checked — PLUGIN_PATH points at
 * uw-theme-blocks only.
 *
 * The block serialises its editor config into a data-attributes JSON blob on the wrapper, which
 * makes the render configuration directly assertable without reaching into the plugin's PHP.
 *
 * ⚠️ This block renders CLIENT-SIDE. The server emits an empty wrapper and a JS app mounts
 * `.people-app` into it. Every people assertion must use auto-retrying matchers — a bare
 * `locator.count()` runs once and will race hydration.
 */

import { test, expect } from '@playwright/test';
import { PEOPLE_LISTING } from '../../../utils/selectors';

const BASE_PAGE = '/uw-people-listing/';

/** The fixture pages, one per colour treatment. */
const VARIANTS = [
  '/uw-people-listing/',
  '/uw-people-listing-badger-red/',
  '/uw-people-listing-blue-gray/',
  '/uw-people-listing-dark-gray/',
  '/uw-people-listing-dark-red/',
  '/uw-people-listing-light-gray/',
];

test.describe('uw-people-listing block', () => {
  test('(a) wrapper renders with a parseable data-attributes payload', async ({ page }) => {
    await page.goto(BASE_PAGE);

    const listing = page.locator(PEOPLE_LISTING.wrapper.css).first();
    await expect(listing, 'uw-people plugin may be deactivated').toHaveCount(1);

    const raw = await listing.getAttribute('data-attributes');
    expect(raw, 'wrapper must carry serialised attributes').toBeTruthy();

    const attrs = JSON.parse(raw!);
    expect(typeof attrs, 'data-attributes must be a JSON object').toBe('object');
    expect(attrs, 'listType drives which people are queried').toHaveProperty('listType');
  });

  test('(b) client-side app hydrates and renders people with profile links', async ({ page }) => {
    await page.goto(BASE_PAGE);

    const listing = page.locator(PEOPLE_LISTING.wrapper.css).first();

    // Auto-retrying: waits for the JS app to mount rather than racing it.
    await expect(listing.locator(PEOPLE_LISTING.app.css)).toBeVisible();
    await expect(listing.locator(PEOPLE_LISTING.person.css).first()).toBeVisible();

    const name = listing.locator(PEOPLE_LISTING.personName.css).first();
    await expect(name).toBeVisible();
    await expect(name).not.toBeEmpty();

    // Each person links through to their staff profile.
    await expect(listing.locator(PEOPLE_LISTING.personLink.css).first()).toHaveAttribute(
      'href',
      /\/staff\//,
    );
  });

  for (const path of VARIANTS) {
    test(`(c) colour variant renders: ${path}`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status(), `expected 200 for ${path}`).toBe(200);

      const listing = page.locator(PEOPLE_LISTING.wrapper.css).first();
      await expect(listing, `no people listing on ${path}`).toBeVisible();
      // Hydration must succeed on every colour variant, not just the base page.
      await expect(listing.locator(PEOPLE_LISTING.person.css).first()).toBeVisible();
    });
  }
});
