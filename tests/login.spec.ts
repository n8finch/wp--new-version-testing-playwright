import { test, expect } from '@playwright/test';
import { login } from '../utils/wpHelpers';
import { WP_URL } from '../utils/env';

test('Log in and go to admin', async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL(`${WP_URL}/wp-admin/`);
});
