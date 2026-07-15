/**
 * Functional tests for the uw-tabbed-content block.
 * Target page: /uw-tabs/
 *
 * Selector source of truth verified 2026-07-15:
 *   - Block wrapper:  [data-wp-interactive="uw-tabbed-content"]  (multiple on page; scope to .first())
 *   - Tab buttons:    button.uw-tabs__list-item[role="tab"]
 *                     aria-selected, tabindex, aria-controls="<uuid>-content", data-tablink, class tab-active
 *   - Tab panels:     .uw-tabs__content[role="tabpanel"]  (hidden attribute when not active)
 *
 * NOTE: All tab panels start with `hidden` in server HTML; the Interactivity API removes it
 * for the active panel on the client. The page has multiple colour-variant tab sets that share
 * the same tablink values — tests scope assertions to the FIRST block wrapper.
 *
 * URL hash is set to the active tab's data-tablink after click.
 * Deep-link: navigating to /uw-tabs/#<tablink> activates the matching tab.
 * Keyboard: ArrowRight moves selection forward within the focused tablist.
 */

import { test, expect } from '@playwright/test';

const PAGE = '/uw-tabs/';

test.describe('tabbed content block', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const blockCount = await page.locator('[data-wp-interactive="uw-tabbed-content"]').count();
    expect(blockCount, 'uw-theme-blocks plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) initial state: first tab selected, one visible panel', async ({ page }) => {
    const block = page.locator('[data-wp-interactive="uw-tabbed-content"]').first();
    const tabs = block.locator('button.uw-tabs__list-item[role="tab"]');
    const panels = block.locator('.uw-tabs__content[role="tabpanel"]');

    const firstTab = tabs.first();

    // First tab must be selected, have tab-active class, and tabindex=0
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
    await expect(firstTab).toHaveClass(/tab-active/);
    await expect(firstTab).toHaveAttribute('tabindex', '0');

    // Remaining tabs must NOT be selected
    const tabCount = await tabs.count();
    for (let i = 1; i < tabCount; i++) {
      await expect(tabs.nth(i)).toHaveAttribute('aria-selected', 'false');
    }

    // Exactly one panel visible within the block
    const panelCount = await panels.count();
    let visibleCount = 0;
    for (let i = 0; i < panelCount; i++) {
      const hidden = await panels.nth(i).getAttribute('hidden');
      if (hidden === null) visibleCount++;
    }
    expect(visibleCount, 'exactly one panel should be visible initially').toBe(1);
  });

  test('(b) click second tab: selection switches, correct panel becomes visible', async ({ page }) => {
    const block = page.locator('[data-wp-interactive="uw-tabbed-content"]').first();
    const tabs = block.locator('button.uw-tabs__list-item[role="tab"]');

    const firstTab = tabs.first();
    const secondTab = tabs.nth(1);

    await secondTab.click();

    // Second tab is now selected
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await expect(secondTab).toHaveClass(/tab-active/);
    await expect(firstTab).toHaveAttribute('aria-selected', 'false');

    // The panel controlled by the second tab is visible; first tab's panel is hidden
    const secondAriaControls = await secondTab.getAttribute('aria-controls');
    const firstAriaControls = await firstTab.getAttribute('aria-controls');

    expect(secondAriaControls, 'second tab must have aria-controls').toBeTruthy();
    expect(firstAriaControls, 'first tab must have aria-controls').toBeTruthy();

    const visiblePanel = block.locator(`#${secondAriaControls}`);
    const hiddenPanel = block.locator(`#${firstAriaControls}`);

    // Active panel: hidden attribute removed
    await expect(visiblePanel).not.toHaveAttribute('hidden');
    // Inactive panel: hidden attribute present
    await expect(hiddenPanel).toHaveAttribute('hidden', '');
  });

  test('(c) URL hash equals clicked tab data-tablink', async ({ page }) => {
    const block = page.locator('[data-wp-interactive="uw-tabbed-content"]').first();
    const tabs = block.locator('button.uw-tabs__list-item[role="tab"]');
    const secondTab = tabs.nth(1);

    // Read the expected tablink from the DOM before clicking
    const expectedTabLink = await secondTab.getAttribute('data-tablink');
    expect(expectedTabLink, 'second tab must have data-tablink').toBeTruthy();

    await secondTab.click();

    // Hash should equal the tablink value
    await expect(page).toHaveURL(new RegExp(`#${expectedTabLink}$`));
  });

  test('(d) deep-link: navigating with hash activates correct tab in first block', async ({ page }) => {
    // Read the second tab's tablink from the already-loaded page
    const block = page.locator('[data-wp-interactive="uw-tabbed-content"]').first();
    const tabs = block.locator('button.uw-tabs__list-item[role="tab"]');
    const secondTab = tabs.nth(1);
    const tabLink = await secondTab.getAttribute('data-tablink');
    expect(tabLink, 'second tab must have data-tablink for deep-link test').toBeTruthy();

    // Navigate away first so the next goto is a genuine full-page load (not a same-page hash jump)
    // Without this, Playwright treats same-origin hash navigation as a non-reload and the
    // Interactivity API's data-wp-init callback does not re-fire.
    await page.goto('/');
    await page.goto(`${PAGE}#${tabLink}`);

    // Re-scope to the first block after navigation
    const block2 = page.locator('[data-wp-interactive="uw-tabbed-content"]').first();
    const tabs2 = block2.locator('button.uw-tabs__list-item[role="tab"]');

    // Find tabs in the first block that have this tablink
    const tabCount = await tabs2.count();
    let matchedTab = null;
    for (let i = 0; i < tabCount; i++) {
      const tl = await tabs2.nth(i).getAttribute('data-tablink');
      if (tl === tabLink) {
        matchedTab = tabs2.nth(i);
        break;
      }
    }

    expect(matchedTab, `No tab with data-tablink="${tabLink}" found in first block`).not.toBeNull();

    // That tab should be selected
    await expect(matchedTab!).toHaveAttribute('aria-selected', 'true');

    // Its panel should be visible
    const ariaControls = await matchedTab!.getAttribute('aria-controls');
    const panel = block2.locator(`#${ariaControls}`);
    await expect(panel).not.toHaveAttribute('hidden');
  });

  test('(e) keyboard ArrowRight advances selection to next tab', async ({ page }) => {
    const block = page.locator('[data-wp-interactive="uw-tabbed-content"]').first();
    const tabs = block.locator('button.uw-tabs__list-item[role="tab"]');
    const firstTab = tabs.first();
    const secondTab = tabs.nth(1);

    // Focus the first (active) tab
    await firstTab.focus();
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');

    // Press ArrowRight
    await page.keyboard.press('ArrowRight');

    // Second tab should now be selected
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await expect(firstTab).toHaveAttribute('aria-selected', 'false');
  });
});
