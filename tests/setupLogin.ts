import { chromium } from '@playwright/test';
import { WP_URL, WP_ADMIN_USER, WP_ADMIN_PASS } from '../utils/env';

async function globalSetup() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto(`${WP_URL}/wp-login.php`);
  await page.fill('#user_login', WP_ADMIN_USER);
  await page.fill('#user_pass', WP_ADMIN_PASS);
  await page.click('#wp-submit');
  await page.waitForURL(`${WP_URL}/wp-admin/**`);

  // Save the authenticated session
  await page.context().storageState({ path: 'storageState.json' });
  await browser.close();
}

export default globalSetup;
