/**
 * Functional tests for the uw-hero-carousel block.
 * Target page: /uw-hero-carousel/
 *
 * Selectors: `HERO_CAROUSEL` in utils/selectors.ts, enforced against the plugin source by
 * tests/frontend/selector-drift.spec.ts. Do not inline selector strings here.
 *
 * Behaviour notes: the live region reads "Viewing slide <N> of <T>" with N injected by the
 * Interactivity API. Dot labels are "Go to slide N"; aria-current binds to the active slide.
 * Six carousels on the page — scope to .first().
 *
 * No autoplay in view.js — initial-state assertions are stable.
 * The carousel init always starts on slide 1 (resetToFirstSlide in carouselInit).
 */

import { test, expect } from '@playwright/test';
import { HERO_CAROUSEL } from '../../../utils/selectors';

const PAGE = '/uw-hero-carousel/';

test.describe('hero carousel block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const carouselCount = await page.locator(HERO_CAROUSEL.wrapper.css).count();
    expect(carouselCount, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) live region contains "Viewing slide 1 of"', async ({ page }) => {
    const carousel = page.locator(HERO_CAROUSEL.wrapper.css).first();
    const liveRegion = carousel.locator(HERO_CAROUSEL.liveRegion.css);

    await expect(liveRegion).toContainText('Viewing slide 1 of');
  });

  test('(b) next button advances to slide 2; previous button returns to slide 1', async ({ page }) => {
    const carousel = page.locator(HERO_CAROUSEL.wrapper.css).first();
    const liveRegion = carousel.locator(HERO_CAROUSEL.liveRegion.css);
    const nextBtn = carousel.locator(HERO_CAROUSEL.nextButton.css);
    const prevBtn = carousel.locator(HERO_CAROUSEL.prevButton.css);

    // Advance to slide 2
    await nextBtn.click();
    await expect(liveRegion).toContainText('Viewing slide 2');

    // Go back to slide 1
    await prevBtn.click();
    await expect(liveRegion).toContainText('Viewing slide 1');
  });

  test('(c) clicking dot 2 sets aria-current on that dot and updates live region', async ({ page }) => {
    const carousel = page.locator(HERO_CAROUSEL.wrapper.css).first();
    const liveRegion = carousel.locator(HERO_CAROUSEL.liveRegion.css);
    const dot2 = carousel.locator('button[aria-label="Go to slide 2"]');

    await dot2.click();

    // Live region reflects slide 2
    await expect(liveRegion).toContainText('Viewing slide 2');

    // aria-current should be set on the dot (Interactivity API binds it via state.isCurrentSlide)
    await expect(dot2).toHaveAttribute('aria-current', 'true');
  });
});
