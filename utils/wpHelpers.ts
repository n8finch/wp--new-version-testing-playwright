import { Page } from '@playwright/test';
import { WP_URL, WP_ADMIN_USER, WP_ADMIN_PASS } from './env';

export async function login(page: Page) {
  await page.goto(`${WP_URL}/wp-login.php`);
  await page.fill('#user_login', WP_ADMIN_USER);
  await page.fill('#user_pass', WP_ADMIN_PASS);
  await page.click('#wp-submit');
  await page.waitForURL(`${WP_URL}/wp-admin/**`);
}

export async function goToAdmin(page: Page) {
  await page.goto(`${WP_URL}/wp-admin/`);
}
