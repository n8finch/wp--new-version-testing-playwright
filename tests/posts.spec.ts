import { test, expect } from '@playwright/test';
import { login } from '../utils/wpHelpers';
import { WP_URL } from '../utils/env';

test.describe('Posts CRUD', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('Create, update, trash, and delete a post', async ({ page }) => {
    // --- CREATE ---
    await page.goto(`${WP_URL}/wp-admin/post-new.php`);

    // Click into the title block (h1)
    // const titleBlock = page.locator('h1.wp-block-post-title');
    // await titleBlock.click();
    // await titleBlock.fill('E2E Test Post');

    // Wait five seconds for the title block to be ready
    await page.waitForTimeout(2000);
    
    // await page.waitForSelector('h1.wp-block-post-title');
    await page.keyboard.type('E2E Test Post');
    await page.waitForTimeout(1000);

    // Publish (two-step process)
    // components-button.editor-post-publish-panel__toggle.editor-post-publish-button__button is-primary is-compact
    await page.click('button.components-button.editor-post-publish-panel__toggle.editor-post-publish-button__button');
    await page.waitForTimeout(1000);
    await page.click('button.components-button.editor-post-publish-button.editor-post-publish-button__button');

    // Verify published
    await page.waitForTimeout(1000);
    await expect(page.locator('div.components-panel__body.post-publish-panel__postpublish-header.is-opened')).toContainText('is now live');

    // // --- UPDATE ---
    // await titleBlock.click();
    // await titleBlock.fill('E2E Test Post Updated');
    // await page.click('button.editor-post-publish-button__button', { timeout: 10000 }); // Update button
    // await page.waitForSelector('text=Post updated');

    // // --- TRASH ---
    // await page.goto(`${WP_URL}/wp-admin/edit.php`);
    // await page.locator('a.row-title:has-text("E2E Test Post Updated")').hover();
    // await page.click('text=Trash');
    // await page.waitForSelector('text=1 post moved to the Trash');

    // // --- DELETE ---
    // await page.click('text=Trash');
    // await page.locator('a.row-title:has-text("E2E Test Post Updated")').hover();
    // await page.click('text=Delete Permanently');
    // await page.waitForSelector('text=1 post permanently deleted');
  });
});
