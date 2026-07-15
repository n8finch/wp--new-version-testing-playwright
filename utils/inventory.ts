import fs from 'fs';
import path from 'path';

export type InventoryItemType = 'page' | 'post' | 'staff' | 'event' | 'archive';

export interface InventoryItem {
  type: InventoryItemType;
  path: string;
  slug: string;
  title: string;
}

export interface Inventory {
  generatedAt: string;
  baseURL: string;
  items: InventoryItem[];
}

const INVENTORY_PATH = path.resolve(__dirname, '../.content-inventory.json');

/**
 * Synchronously reads the content inventory written by global-setup.ts.
 * Throws if the file does not exist (global setup did not run).
 */
export function readInventory(): Inventory {
  if (!fs.existsSync(INVENTORY_PATH)) {
    throw new Error(
      `Content inventory not found at ${INVENTORY_PATH}. ` +
        'Run globalSetup first (npx playwright test) to generate it.',
    );
  }
  const raw = fs.readFileSync(INVENTORY_PATH, 'utf-8');
  return JSON.parse(raw) as Inventory;
}
