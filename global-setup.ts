import { request } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { WP_URL } from './utils/env';
import type { Inventory, InventoryItem, InventoryItemType } from './utils/inventory';

const INVENTORY_PATH = path.resolve(__dirname, '.content-inventory.json');

interface WPRestItem {
  id: number;
  slug: string;
  link: string;
  title: { rendered: string } | string;
}

function getTitle(item: WPRestItem): string {
  if (typeof item.title === 'string') return item.title;
  return item.title?.rendered ?? item.slug;
}

async function fetchAll(
  context: Awaited<ReturnType<typeof request.newContext>>,
  endpoint: string,
  type: InventoryItemType,
): Promise<InventoryItem[]> {
  const results: InventoryItem[] = [];
  let page = 1;

  while (true) {
    const url = `${WP_URL}/wp-json/wp/v2/${endpoint}?per_page=100&_fields=id,slug,link,title&page=${page}`;
    const response = await context.get(url);

    if (!response.ok()) {
      if (response.status() === 400 && page > 1) break; // no more pages
      // 404 means the post type isn't registered — skip gracefully
      if (response.status() === 404) {
        console.warn(`[global-setup] ${endpoint} returned 404 — skipping`);
        break;
      }
      throw new Error(
        `[global-setup] Failed to fetch ${url}: ${response.status()} ${response.statusText()}`,
      );
    }

    const items: WPRestItem[] = await response.json();
    if (items.length === 0) break;

    for (const item of items) {
      const itemPath = new URL(item.link).pathname;
      results.push({
        type,
        path: itemPath,
        slug: item.slug,
        title: getTitle(item),
      });
    }

    const total = parseInt(response.headers()['x-wp-total'] ?? '0', 10);
    if (results.length >= total) break;
    page++;
  }

  return results;
}

async function globalSetup() {
  let context: Awaited<ReturnType<typeof request.newContext>>;

  try {
    context = await request.newContext({
      baseURL: WP_URL,
      ignoreHTTPSErrors: true,
    });
  } catch (err) {
    throw new Error(
      `[global-setup] Could not create request context for ${WP_URL}. Is the site running?\n${err}`,
    );
  }

  // Quick health check
  try {
    const health = await context.get(WP_URL);
    if (!health.ok()) {
      throw new Error(`Site returned ${health.status()} ${health.statusText()}`);
    }
  } catch (err) {
    throw new Error(
      `[global-setup] Site at ${WP_URL} is not reachable. Is the site running?\n${err}`,
    );
  }

  console.log(`[global-setup] Fetching content inventory from ${WP_URL}…`);

  const [pages, posts, staff, events] = await Promise.all([
    fetchAll(context, 'pages', 'page'),
    fetchAll(context, 'posts', 'post'),
    fetchAll(context, 'uw_staff', 'staff'),
    fetchAll(context, 'uw_event', 'event'),
  ]);

  const items: InventoryItem[] = [
    // Homepage
    { type: 'page', path: '/', slug: 'home', title: 'Homepage' },
    ...pages.filter((p) => p.path !== '/'),
    ...posts,
    ...staff,
    ...events,
    // Events archive
    { type: 'archive', path: '/events/', slug: 'events', title: 'Events Archive' },
  ];

  const inventory: Inventory = {
    generatedAt: new Date().toISOString(),
    baseURL: WP_URL,
    items,
  };

  fs.writeFileSync(INVENTORY_PATH, JSON.stringify(inventory, null, 2));
  console.log(
    `[global-setup] Inventory written: ${items.length} items ` +
      `(${pages.length} pages, ${posts.length} posts, ${staff.length} staff, ${events.length} events, 1 archive)`,
  );

  await context.dispose();
}

export default globalSetup;
