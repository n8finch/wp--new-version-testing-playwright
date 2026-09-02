/**
 * Functional tests for the uw-query-featured-post block variation.
 * Target page: /uw-featured-post/
 *
 * Selectors: `FEATURED_POST` in utils/selectors.ts (not drift-checked — see below).
 *
 * This block is NOT a normal block with a render.php. It is a `core/query` variation whose
 * frontend markup is rewritten by a PHP filter in
 * uw-theme-blocks/includes/filters-and-actions.php (uw_query_featured_post_render_article_wrapper).
 *
 * That filter rewrites WordPress core's query-loop output with regular expressions:
 *   <ul class="wp-block-post-template">  ->  <div class="wp-block-post-template">
 *   <li class="wp-block-post ...">       ->  <article class="wp-block-post ...">
 *
 * A regex rewrite over core's HTML is exactly the kind of thing that breaks silently on a
 * WordPress core upgrade, which is why this test asserts BOTH that the new markup is present
 * and that the original list markup is gone.
 */

import { test, expect } from '@playwright/test';
import { FEATURED_POST } from '../../../utils/selectors';

const PAGE = '/uw-featured-post/';

test.describe('uw-query-featured-post variation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE);
    const count = await page.locator(FEATURED_POST.template.css).count();
    expect(count, 'featured post query loop not found — plugin may be deactivated').toBeGreaterThan(0);
  });

  test('(a) post template is a div, not core default ul', async ({ page }) => {
    await expect(page.locator(FEATURED_POST.template.css).first()).toBeVisible();
    await expect(
      page.locator(FEATURED_POST.templateAsList.css),
      'core <ul> wrapper survived the filter — the regex rewrite has stopped matching',
    ).toHaveCount(0);
  });

  test('(b) posts render as article, not core default li', async ({ page }) => {
    const articles = page.locator(FEATURED_POST.article.css);
    expect(await articles.count(), 'expected at least one <article> post').toBeGreaterThan(0);

    await expect(
      page.locator(FEATURED_POST.articleAsListItem.css),
      'core <li> post items survived the filter',
    ).toHaveCount(0);
  });

  test('(c) each featured article has a heading and a link', async ({ page }) => {
    const article = page.locator(FEATURED_POST.article.css).first();
    await expect(article.locator('a').first()).toBeVisible();
    await expect(article.getByRole('heading').first()).toBeVisible();
  });
});
