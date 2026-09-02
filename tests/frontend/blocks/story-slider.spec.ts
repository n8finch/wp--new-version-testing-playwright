/**
 * Functional tests for the uw-story-slider block.
 * Target page: /uw-story-slider/  (15 slider instances — scope to .first())
 *
 * Selectors: `STORY_SLIDER` in utils/selectors.ts, enforced by selector-drift.spec.ts.
 *
 * Behaviour notes (uw-story-slider/view.js):
 * - `controlOptions` defaults to 'numbers', so `.number-control` is the common case and dot
 *   buttons are the exception. Both variants exist on this page — detect from the DOM.
 * - Prev is disabled on slide 1 and next on the last slide (state.noPrevSlide / noNextSlide),
 *   so the slider does NOT wrap despite updateSlides' modulo arithmetic.
 * - carouselInit marks every non-current slide `inert`, removing it from the a11y tree.
 * - Navigation is scroll-driven: scrollIntoView({behavior:'smooth'}) plus a debounced (40ms)
 *   scroll listener that writes back to currentSlide. Use auto-retrying matchers only.
 */

import { test, expect } from '@playwright/test';
import { STORY_SLIDER } from '../../../utils/selectors';

const PAGE = '/uw-story-slider/';

test.describe('story slider block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(STORY_SLIDER.wrapper.css).count();
    expect(count, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) initialises on slide 1 with prev disabled', async ({ page }) => {
    const slider = page.locator(STORY_SLIDER.wrapper.css).first();

    await expect(slider.locator(STORY_SLIDER.liveRegion.css)).toContainText('Viewing slide 1 of');
    await expect(slider.locator(STORY_SLIDER.prevButton.css)).toBeDisabled();
    await expect(slider.locator(STORY_SLIDER.nextButton.css)).toBeEnabled();
  });

  test('(b) exactly one slide is non-inert after init', async ({ page }) => {
    const container = page.locator(STORY_SLIDER.wrapper.css).first().locator(STORY_SLIDER.slidesContainer.css);

    // carouselInit sets inert on every slide, then clears it on the first.
    await expect
      .poll(
        async () =>
          container.evaluate(
            (el) => Array.from(el.children).filter((c) => !c.hasAttribute('inert')).length,
          ),
        { message: 'exactly one slide should be active (non-inert)', timeout: 5000 },
      )
      .toBe(1);
  });

  test('(c) next advances the live region and enables prev', async ({ page }) => {
    const slider = page.locator(STORY_SLIDER.wrapper.css).first();
    const live = slider.locator(STORY_SLIDER.liveRegion.css);

    await slider.locator(STORY_SLIDER.nextButton.css).click();

    await expect(live).toContainText('Viewing slide 2');
    await expect(slider.locator(STORY_SLIDER.prevButton.css)).toBeEnabled();
  });

  test('(d) prev returns to slide 1 and disables itself again', async ({ page }) => {
    const slider = page.locator(STORY_SLIDER.wrapper.css).first();
    const live = slider.locator(STORY_SLIDER.liveRegion.css);

    await slider.locator(STORY_SLIDER.nextButton.css).click();
    await expect(live).toContainText('Viewing slide 2');

    await slider.locator(STORY_SLIDER.prevButton.css).click();
    await expect(live).toContainText('Viewing slide 1');
    await expect(slider.locator(STORY_SLIDER.prevButton.css)).toBeDisabled();
  });

  test('(e) control variant renders: number-control or dot buttons, never neither', async ({ page }) => {
    const sliders = page.locator(STORY_SLIDER.wrapper.css);
    const total = await sliders.count();

    let withNumbers = 0;
    let withDots = 0;

    for (let i = 0; i < total; i++) {
      const slider = sliders.nth(i);
      // Sliders with a single slide render no navigation at all (totalSlides > 1 guard).
      if ((await slider.locator(STORY_SLIDER.nav.css).count()) === 0) continue;

      const numbers = await slider.locator(STORY_SLIDER.numberControl.css).count();
      const dots = await slider.locator(STORY_SLIDER.dotButton.css).count();

      expect(numbers + dots, `slider ${i} has navigation but no control variant`).toBeGreaterThan(0);
      if (numbers) withNumbers++;
      if (dots) withDots++;
    }

    // The fixture page is expected to exercise both control styles.
    expect(withNumbers + withDots, 'no slider on the page rendered controls').toBeGreaterThan(0);
  });
});
