/**
 * Functional tests for the uw-accordion / uw-accordion-group blocks.
 * Target page: /accordion-block/
 *
 * Selector source of truth verified 2026-07-15:
 *   - Group wrapper:  [data-wp-interactive="uw-accordion-group"]
 *   - Trigger:        button.accordion-trigger   (aria-expanded, aria-controls="sect-<uuid>")
 *   - Body region:    .accordion-body-wrapper[role="region"]  (id="sect-<uuid>")
 *   - Expand all:     button.accordions-expand   (disabled when all open)
 *   - Collapse all:   button.accordions-collapse (disabled when none open; starts disabled)
 *
 * Session storage: keyed by group_uuid; persists isOpen per accordion uuid.
 * URL hash: set to headingSlug when accordion opens; cleared on collapse / expand-all.
 */

import { test, expect } from '@playwright/test';

const PAGE = '/accordion-block/';

test.describe('accordion block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    // Fail fast if the plugin is not active
    const groupCount = await page.locator('[data-wp-interactive="uw-accordion-group"]').count();
    expect(groupCount, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) toggle: first trigger starts collapsed, click opens, click again closes', async ({ page }) => {
    const group = page.locator('[data-wp-interactive="uw-accordion-group"]').first();
    const trigger = group.locator('button.accordion-trigger').first();

    // Initial state — server-rendered aria-expanded=false
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Get the controlled region id
    const ariaControls = await trigger.getAttribute('aria-controls');
    expect(ariaControls, 'trigger must have aria-controls').toBeTruthy();
    const region = page.locator(`#${ariaControls}`);

    // Region should be hidden/collapsed initially
    await expect(region).not.toBeVisible();

    // Click to open
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(region).toBeVisible();

    // Click again to close
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(region).not.toBeVisible();
  });

  test('(b) URL hash is set after opening an accordion', async ({ page }) => {
    const group = page.locator('[data-wp-interactive="uw-accordion-group"]').first();
    const trigger = group.locator('button.accordion-trigger').first();

    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // URL hash should now contain the heading slug
    await expect(page).toHaveURL(/#.+/);
  });

  test('(c) sessionStorage persists open state across navigation (same tab)', async ({ page }) => {
    const group = page.locator('[data-wp-interactive="uw-accordion-group"]').first();
    const trigger = group.locator('button.accordion-trigger').first();

    // Open the first accordion
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Navigate to the same page WITHOUT a hash so the hash deep-link doesn't re-open it
    await page.goto(PAGE);

    // The group wrapper and trigger must still exist after reload
    const group2 = page.locator('[data-wp-interactive="uw-accordion-group"]').first();
    const trigger2 = group2.locator('button.accordion-trigger').first();

    // sessionStorage should have restored the open state
    await expect(trigger2).toHaveAttribute('aria-expanded', 'true');
  });

  test('(d) expand-all opens all triggers; collapse-all closes all', async ({ page }) => {
    const group = page.locator('[data-wp-interactive="uw-accordion-group"]').first();
    const expandBtn = group.locator('button.accordions-expand');
    const collapseBtn = group.locator('button.accordions-collapse');
    const triggers = group.locator('button.accordion-trigger');

    // Expand all
    await expandBtn.click();

    const triggerCount = await triggers.count();
    for (let i = 0; i < triggerCount; i++) {
      await expect(triggers.nth(i)).toHaveAttribute('aria-expanded', 'true');
    }
    // Expand-all button should now be disabled (all are open)
    await expect(expandBtn).toBeDisabled();

    // Collapse all
    await collapseBtn.click();

    for (let i = 0; i < triggerCount; i++) {
      await expect(triggers.nth(i)).toHaveAttribute('aria-expanded', 'false');
    }
  });
});
