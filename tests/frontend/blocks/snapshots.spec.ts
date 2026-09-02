/**
 * Snapshot coverage for every interactive block, at every meaningful state.
 *
 * Two snapshot kinds per state, because they catch different regressions:
 *   - ARIA snapshot   — the accessibility tree. Stable against CSS/font/image churn; catches
 *                       structural and semantic breakage (a button that stops reporting
 *                       aria-expanded, a panel that loses its role).
 *   - Pixel screenshot — scoped to the BLOCK ELEMENT, not the page, so unrelated content edits
 *                       elsewhere on the fixture page do not invalidate it.
 *
 * Kept separate from the behavioural specs so a snapshot diff never obscures which behaviour
 * actually broke. Selectors come from utils/selectors.ts (enforced by selector-drift.spec.ts).
 *
 * Regenerate baselines:  ./node_modules/.bin/playwright test tests/frontend/blocks/snapshots.spec.ts --update-snapshots
 */

import { test, expect, type Page, type Locator } from '@playwright/test';
import { ACCORDION, TABS, HERO_CAROUSEL, BACK_TO_TOP } from '../../../utils/selectors';
import { softAxeCheck } from '../../../utils/a11y';

/** Capture both snapshot kinds for one state, plus a soft a11y scan of that state. */
async function captureState(
  page: Page,
  testInfo: Parameters<typeof softAxeCheck>[1],
  block: Locator,
  name: string,
): Promise<void> {
  await expect(block).toMatchAriaSnapshot({ name: `${name}.aria.yml` });
  await expect(block).toHaveScreenshot(`${name}.png`);
  await softAxeCheck(page, testInfo, name);
}

test.describe('accordion snapshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/accordion-block/');
  });

  test('collapsed, single-open and expand-all states', async ({ page }, testInfo) => {
    const group = page.locator(ACCORDION.groupWrapper.css).first();
    const triggers = group.locator(ACCORDION.trigger.css);

    await expect(triggers.first()).toHaveAttribute('aria-expanded', 'false');
    await captureState(page, testInfo, group, 'accordion-collapsed');

    await triggers.first().click();
    await expect(triggers.first()).toHaveAttribute('aria-expanded', 'true');
    await captureState(page, testInfo, group, 'accordion-first-open');

    await group.locator(ACCORDION.expandAll.css).click();
    await expect(group.locator(ACCORDION.expandAll.css)).toBeDisabled();
    await captureState(page, testInfo, group, 'accordion-all-expanded');
  });
});

test.describe('tabs snapshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/uw-tabs/');
  });

  test('first-tab and second-tab states', async ({ page }, testInfo) => {
    const block = page.locator(TABS.wrapper.css).first();
    const tabs = block.locator(TABS.tab.css);

    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await captureState(page, testInfo, block, 'tabs-first-selected');

    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await captureState(page, testInfo, block, 'tabs-second-selected');
  });
});

test.describe('hero carousel snapshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/uw-hero-carousel/');
  });

  test('slide one and slide two states', async ({ page }, testInfo) => {
    const carousel = page.locator(HERO_CAROUSEL.wrapper.css).first();
    const liveRegion = carousel.locator(HERO_CAROUSEL.liveRegion.css);

    await expect(liveRegion).toContainText('Viewing slide 1 of');
    await captureState(page, testInfo, carousel, 'hero-carousel-slide-1');

    await carousel.locator(HERO_CAROUSEL.nextButton.css).click();
    await expect(liveRegion).toContainText('Viewing slide 2');
    await captureState(page, testInfo, carousel, 'hero-carousel-slide-2');
  });
});

test.describe('back-to-top snapshots', () => {
  test('default state', async ({ page }, testInfo) => {
    await page.goto('/back-to-top/');
    const link = page.locator(BACK_TO_TOP.link.css).first();
    await expect(link).toBeVisible();
    await captureState(page, testInfo, link, 'back-to-top-default');
  });
});
