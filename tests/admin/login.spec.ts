import { test, expect } from '@playwright/test';
import { hasAdminCreds } from '../../utils/env';

test.skip(!hasAdminCreds(), 'No real admin credentials set — skipping admin tests.');

test('admin dashboard is accessible', async ({ page }) => {
  await page.goto('/wp-admin/');

  await expect(page.locator('#wpadminbar')).toBeVisible();
  await expect(page.locator('#adminmenu')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});
