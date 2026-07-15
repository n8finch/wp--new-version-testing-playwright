import { test, expect } from '@playwright/test';
import { collectConsoleErrors, filterAllowed } from '../../utils/console-errors';

test('events archive: 200, h1 visible, contains event links', async ({ page }) => {
  const errors = collectConsoleErrors(page);

  const response = await page.goto('/events/');
  expect(response?.status(), 'Expected 200 for /events/').toBe(200);

  await expect(page.locator('h1').first()).toBeVisible();

  // There should be at least one link whose href contains /event/
  const eventLinks = page.locator('a[href*="/event/"]');
  await expect(eventLinks.first()).toBeVisible();
  const count = await eventLinks.count();
  expect(count, 'Expected at least one /event/ link on the archive page').toBeGreaterThanOrEqual(1);

  const unexpected = filterAllowed(errors);
  expect(unexpected, 'Unexpected console errors on /events/').toEqual([]);
});
