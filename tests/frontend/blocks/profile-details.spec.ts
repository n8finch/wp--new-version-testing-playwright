/**
 * Functional tests for the uw-profile-details block (uw-people plugin).
 * Target pages: /staff/goins-matt/, /staff/klinner-jenna/, /staff/valdez-jose/
 *
 * Selectors: `PROFILE_DETAILS` in utils/selectors.ts. NOT drift-checked — different plugin.
 *
 * ⚠️ This is a MARKER block. Its render.php emits nothing but an HTML comment:
 *     <!-- Content from the UW Profile Details Block -->
 * The visible profile content is rendered by the uw-people single-staff template around that
 * marker, not by the block. So there is no `wp-block-uw-people-*` wrapper to select — the block's
 * presence is asserted via the comment in page source, and its effect via the rendered profile.
 *
 * NOTE: the template renders TWO `.uw-people-image` blocks — one for mobile, one for desktop —
 * and hides one by CSS at any given width. Always scope image assertions to the VISIBLE one.
 */

import { test, expect } from '@playwright/test';
import { PROFILE_DETAILS } from '../../../utils/selectors';

const PROFILES = ['/staff/goins-matt/', '/staff/klinner-jenna/', '/staff/valdez-jose/'];

test.describe('uw-profile-details block', () => {
  test('(a) marker comment is emitted on every staff profile', async ({ page }) => {
    for (const path of PROFILES) {
      await page.goto(path);
      const html = await page.content();
      expect(html, `${path} is missing the profile-details block marker`).toContain(
        PROFILE_DETAILS.marker,
      );
    }
  });

  test('(b) profile renders a name heading, image and info groups', async ({ page }) => {
    await page.goto(PROFILES[0]);

    const title = page.locator(PROFILE_DETAILS.title.css);
    await expect(title).toBeVisible();
    await expect(title).not.toBeEmpty();

    // Two image blocks exist (mobile + desktop); exactly the visible one is asserted.
    await expect(
      page.locator(PROFILE_DETAILS.image.css).filter({ visible: true }).first(),
    ).toBeVisible();

    const groups = page.locator(PROFILE_DETAILS.info.css).first().locator(PROFILE_DETAILS.infoGroup.css);
    expect(await groups.count(), 'expected profile info groups').toBeGreaterThan(0);
  });

  test('(c) profile image has meaningful alt text', async ({ page }) => {
    await page.goto(PROFILES[0]);

    const img = page
      .locator(PROFILE_DETAILS.image.css)
      .filter({ visible: true })
      .first()
      .locator('img');
    await expect(img).toHaveCount(1);

    const alt = await img.getAttribute('alt');
    expect(alt, 'staff photo must have alt text').toBeTruthy();
    expect(alt!.trim().length, 'alt text must not be blank').toBeGreaterThan(0);
  });

  test('(d) contact email renders as a mailto link', async ({ page }) => {
    await page.goto(PROFILES[0]);

    const mailto = page.locator(PROFILE_DETAILS.info.css).locator(PROFILE_DETAILS.emailLink.css).first();
    await expect(mailto).toBeVisible();
    await expect(mailto).toHaveAttribute('href', /^mailto:.+@.+/);
  });
});
