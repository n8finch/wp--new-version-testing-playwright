import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { WP_ADMIN_USER, WP_ADMIN_PASS, hasAdminCreds } from '../../utils/env';

const AUTH_FILE = path.resolve(__dirname, '../../.auth/admin.json');

setup('authenticate as admin', async ({ page }) => {
  if (!hasAdminCreds()) {
    // Write an empty storageState so the admin project can still load it
    fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
    fs.writeFileSync(AUTH_FILE, JSON.stringify({ cookies: [], origins: [] }));
    setup.skip(true, 'No real admin credentials set — admin tests will be skipped.');
    return;
  }

  await page.goto('/wp-login.php');
  await page.fill('#user_login', WP_ADMIN_USER);
  await page.fill('#user_pass', WP_ADMIN_PASS);
  await page.click('#wp-submit');

  await expect(page).toHaveURL(/\/wp-admin\//);

  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
});
