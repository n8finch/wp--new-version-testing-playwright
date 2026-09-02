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
import {
  ACCORDION,
  TABS,
  HERO_CAROUSEL,
  BACK_TO_TOP,
  STORY_SLIDER,
  UW_LINK,
  GROUP_OF_LINKS,
  QUOTE,
  PEOPLE_LISTING,
  EVENTS_LIST,
  FEATURED_POST,
  EMBEDS,
  PROFILE_DETAILS,
  EVENT_DETAILS,
} from '../../../utils/selectors';
import { softAxeCheck } from '../../../utils/a11y';

/**
 * Deliberately NOT snapshotted:
 *   - uw-today-wisc — renders a live events.wisc.edu feed that changes daily, so both the ARIA
 *     tree and the pixels would churn every run. Covered by today-wisc.spec.ts instead.
 *   - Embed iframe contents — remote and out of our control; only the figure wrapper is captured.
 */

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

/** ARIA-only capture, for states whose pixels are not ours to control (remote iframes). */
async function captureAriaOnly(
  page: Page,
  testInfo: Parameters<typeof softAxeCheck>[1],
  block: Locator,
  name: string,
): Promise<void> {
  await expect(block).toMatchAriaSnapshot({ name: `${name}.aria.yml` });
  await softAxeCheck(page, testInfo, name);
}

// Each captured state costs an ARIA snapshot + a pixel snapshot + an axe scan, so these tests
// legitimately need more than the 30s default.
test.describe.configure({ timeout: 90_000 });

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

test.describe('story slider snapshots', () => {
  test('slide one and slide two states', async ({ page }, testInfo) => {
    await page.goto('/uw-story-slider/');
    const slider = page.locator(STORY_SLIDER.wrapper.css).first();
    const live = slider.locator(STORY_SLIDER.liveRegion.css);

    await expect(live).toContainText('Viewing slide 1 of');
    await captureState(page, testInfo, slider, 'story-slider-slide-1');

    await slider.locator(STORY_SLIDER.nextButton.css).click();
    await expect(live).toContainText('Viewing slide 2');
    await captureState(page, testInfo, slider, 'story-slider-slide-2');
  });
});

test.describe('uw-link snapshots', () => {
  // no-arrow has NO class of its own — render.php omits it — so it is selected by exclusion.
  const VARIANTS: Array<[string, string]> = [
    ['circle-arrow', '.wp-block-uw-blocks-uw-link.circle-arrow'],
    ['plain-arrow', '.wp-block-uw-blocks-uw-link.plain-arrow'],
    ['no-arrow', '.wp-block-uw-blocks-uw-link:not(.circle-arrow):not(.plain-arrow)'],
  ];

  for (const [variant, css] of VARIANTS) {
    test(`${variant} variant`, async ({ page }, testInfo) => {
      await page.goto('/uw-link/');
      const link = page.locator(css).first();
      await expect(link).toBeVisible();
      await captureState(page, testInfo, link, `uw-link-${variant}`);
    });
  }
});

test.describe('group-of-links snapshots', () => {
  test('default grid state', async ({ page }, testInfo) => {
    await page.goto('/group-of-links/');
    const group = page.locator(GROUP_OF_LINKS.wrapper.css).first();
    await expect(group.locator(GROUP_OF_LINKS.item.css).first()).toBeVisible();
    await captureState(page, testInfo, group, 'group-of-links-default');
  });
});

test.describe('quote snapshots', () => {
  test('pullquote and blockquote styles', async ({ page }, testInfo) => {
    await page.goto('/uw-quote/');

    const pull = page.locator(QUOTE.pullquote.css).first();
    await expect(pull).toBeVisible();
    await captureState(page, testInfo, pull, 'quote-pullquote');

    const block = page.locator(QUOTE.blockquoteStyle.css).first();
    await expect(block).toBeVisible();
    await captureState(page, testInfo, block, 'quote-blockquote');
  });
});

test.describe('featured post snapshots', () => {
  test('filtered article markup', async ({ page }, testInfo) => {
    await page.goto('/uw-featured-post/');
    const article = page.locator(FEATURED_POST.article.css).first();
    await expect(article).toBeVisible();
    await captureState(page, testInfo, article, 'featured-post-article');
  });
});

test.describe('events list snapshots', () => {
  test('default list state', async ({ page }, testInfo) => {
    await page.goto('/uw-events-list/');
    const list = page.locator(EVENTS_LIST.wrapper.css).first();
    await expect(list.locator(EVENTS_LIST.item.css).first()).toBeVisible();
    await captureState(page, testInfo, list, 'events-list-default');
  });
});

test.describe('people listing snapshots', () => {
  test('hydrated listing state', async ({ page }, testInfo) => {
    await page.goto('/uw-people-listing/');
    const listing = page.locator(PEOPLE_LISTING.wrapper.css).first();

    // Client-side rendered — wait for the app to mount before capturing anything.
    await expect(listing.locator(PEOPLE_LISTING.person.css).first()).toBeVisible();
    await captureState(page, testInfo, listing, 'people-listing-default');
  });
});

test.describe('embed snapshots', () => {
  // ARIA only throughout: embed iframes render remote third-party content that we neither
  // control nor should baseline as pixels.
  const PROVIDERS: Array<[string, RegExp]> = [
    ['arcgis', /arcgis\.com/i],
    ['box', /box\.com/i],
    ['google-file', /(docs|drive|calendar|www)\.google\.com/i],
    ['kaltura', /kaltura\.com/i],
    ['qualtrics', /qualtrics\.com/i],
    ['redcap', /redcap\.wisc\.edu/i],
    ['tableau', /viz\.wisc\.edu/i],
  ];

  for (const [provider, hostPattern] of PROVIDERS) {
    test(`${provider} embed wrapper`, async ({ page }, testInfo) => {
      await page.goto('/embed-block/');

      // Provider classes are not discriminating (six of seven share `embed-handler`), so find
      // the figure by its iframe src host instead.
      const index = await page
        .locator(`${EMBEDS.figure.css}`)
        .evaluateAll(
          (figures, pattern) =>
            figures.findIndex((f) => new RegExp(pattern, 'i').test(f.querySelector('iframe')?.getAttribute('src') ?? '')),
          hostPattern.source,
        );

      expect(index, `no ${provider} embed on the fixture page`).toBeGreaterThanOrEqual(0);

      const figure = page.locator(EMBEDS.figure.css).nth(index);
      await expect(figure).toBeVisible();
      await captureAriaOnly(page, testInfo, figure, `embed-${provider}`);
    });
  }
});

test.describe('profile details snapshots', () => {
  test('single staff profile state', async ({ page }, testInfo) => {
    await page.goto('/staff/goins-matt/');
    // Marker block: snapshot the template-rendered profile it stands in for.
    const info = page.locator(PROFILE_DETAILS.info.css).first();
    await expect(info).toBeVisible();
    await captureState(page, testInfo, info, 'profile-details-default');
  });
});

test.describe('event details snapshots', () => {
  test('single event state', async ({ page }, testInfo) => {
    await page.goto('/event/wiscweb-lunch-and-learn-april/');
    const details = page.locator(EVENT_DETAILS.details.css).first();
    await expect(details).toBeVisible();
    await captureState(page, testInfo, details, 'event-details-default');
  });
});
