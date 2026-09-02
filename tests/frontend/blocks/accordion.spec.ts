/**
 * Functional tests for the uw-accordion / uw-accordion-group blocks.
 * Target page: /accordion-block/
 *
 * Selectors: `ACCORDION` in utils/selectors.ts, enforced against the plugin source by
 * tests/frontend/selector-drift.spec.ts. Do not inline selector strings here.
 *
 * Behaviour notes: expand-all is disabled when all are open; collapse-all is disabled when
 * none are (it starts disabled). Triggers carry aria-expanded and aria-controls="sect-<uuid>".
 *
 * Session storage: keyed by group_uuid; persists isOpen per accordion uuid.
 * URL hash: set to headingSlug when accordion opens; cleared on collapse / expand-all.
 */

import { test, expect } from '@playwright/test';
import { ACCORDION } from '../../../utils/selectors';

const PAGE = '/accordion-block/';

test.describe('accordion block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    // Fail fast if the plugin is not active
    const groupCount = await page.locator(ACCORDION.groupWrapper.css).count();
    expect(groupCount, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) toggle: first trigger starts collapsed, click opens, click again closes', async ({ page }) => {
    const group = page.locator(ACCORDION.groupWrapper.css).first();
    const trigger = group.locator(ACCORDION.trigger.css).first();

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
    const group = page.locator(ACCORDION.groupWrapper.css).first();
    const trigger = group.locator(ACCORDION.trigger.css).first();

    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // URL hash should now contain the heading slug
    await expect(page).toHaveURL(/#.+/);
  });

  test('(c) sessionStorage persists open state across navigation (same tab)', async ({ page }) => {
    const group = page.locator(ACCORDION.groupWrapper.css).first();
    const trigger = group.locator(ACCORDION.trigger.css).first();

    // Open the first accordion
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Navigate to the same page WITHOUT a hash so the hash deep-link doesn't re-open it
    await page.goto(PAGE);

    // The group wrapper and trigger must still exist after reload
    const group2 = page.locator(ACCORDION.groupWrapper.css).first();
    const trigger2 = group2.locator(ACCORDION.trigger.css).first();

    // sessionStorage should have restored the open state
    await expect(trigger2).toHaveAttribute('aria-expanded', 'true');
  });

  test('(d) expand-all opens all triggers; collapse-all closes all', async ({ page }) => {
    const group = page.locator(ACCORDION.groupWrapper.css).first();
    const expandBtn = group.locator(ACCORDION.expandAll.css);
    const collapseBtn = group.locator(ACCORDION.collapseAll.css);
    const triggers = group.locator(ACCORDION.trigger.css);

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
