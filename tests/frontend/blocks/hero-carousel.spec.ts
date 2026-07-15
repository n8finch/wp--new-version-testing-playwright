/**
 * Functional tests for the uw-hero-carousel block.
 * Target page: /uw-hero-carousel/
 *
 * Selector source of truth verified 2026-07-15:
 *   - Block wrapper:     section[data-wp-interactive="uw-hero-carousel"]  (6 on page; scope to .first())
 *   - Live region:       .screen-reader-text[aria-live="polite"]
 *                        Text format: "Viewing slide <N> of <T>"  (N injected by Interactivity API)
 *   - Next button:       button[aria-label="go to next slide"]
 *   - Prev button:       button[aria-label="go to previous slide"]
 *   - Dot buttons:       button[aria-label="Go to slide N"]
 *                        aria-current bound by Interactivity API when slide is active
 *
 * No autoplay in view.js — initial-state assertions are stable.
 * The carousel init always starts on slide 1 (resetToFirstSlide in carouselInit).
 */

import { test, expect } from '@playwright/test';

const PAGE = '/uw-hero-carousel/';

test.describe('hero carousel block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const carouselCount = await page.locator('[data-wp-interactive="uw-hero-carousel"]').count();
    expect(carouselCount, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) live region contains "Viewing slide 1 of"', async ({ page }) => {
    const carousel = page.locator('[data-wp-interactive="uw-hero-carousel"]').first();
    const liveRegion = carousel.locator('.screen-reader-text[aria-live="polite"]');

    await expect(liveRegion).toContainText('Viewing slide 1 of');
  });

  test('(b) next button advances to slide 2; previous button returns to slide 1', async ({ page }) => {
    const carousel = page.locator('[data-wp-interactive="uw-hero-carousel"]').first();
    const liveRegion = carousel.locator('.screen-reader-text[aria-live="polite"]');
    const nextBtn = carousel.locator('button[aria-label="go to next slide"]');
    const prevBtn = carousel.locator('button[aria-label="go to previous slide"]');

    // Advance to slide 2
    await nextBtn.click();
    await expect(liveRegion).toContainText('Viewing slide 2');

    // Go back to slide 1
    await prevBtn.click();
    await expect(liveRegion).toContainText('Viewing slide 1');
  });

  test('(c) clicking dot 2 sets aria-current on that dot and updates live region', async ({ page }) => {
    const carousel = page.locator('[data-wp-interactive="uw-hero-carousel"]').first();
    const liveRegion = carousel.locator('.screen-reader-text[aria-live="polite"]');
    const dot2 = carousel.locator('button[aria-label="Go to slide 2"]');

    await dot2.click();

    // Live region reflects slide 2
    await expect(liveRegion).toContainText('Viewing slide 2');

    // aria-current should be set on the dot (Interactivity API binds it via state.isCurrentSlide)
    await expect(dot2).toHaveAttribute('aria-current', 'true');
  });
});
