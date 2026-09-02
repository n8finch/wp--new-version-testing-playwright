import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const WP_URL = process.env.WP_URL ?? 'https://theme-and-core-testing.test';
export const WP_ADMIN_USER = process.env.WP_ADMIN_USER ?? '';
export const WP_ADMIN_PASS = process.env.WP_ADMIN_PASS ?? '';

/**
 * Filesystem path to the uw-theme-blocks plugin checkout (the symlink target under
 * wp-content/plugins). Used by the selector drift check to read the block source the
 * site actually serves. Unset is fine — that check skips.
 */
export const PLUGIN_PATH = process.env.PLUGIN_PATH ?? '';

const PLACEHOLDER_CREDS = new Set(['asdf', 'admin', 'password', '']);

/**
 * Returns false when either credential is missing or is a known placeholder value.
 * Admin tests skip when this returns false.
 */
export function hasAdminCreds(): boolean {
  return !PLACEHOLDER_CREDS.has(WP_ADMIN_USER) && !PLACEHOLDER_CREDS.has(WP_ADMIN_PASS);
}
