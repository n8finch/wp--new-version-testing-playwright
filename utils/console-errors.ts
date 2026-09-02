import type { Page } from '@playwright/test';

/**
 * Patterns for noise we do not want to fail tests on.
 * Each entry should have a comment explaining why it is allowed.
 */
export const CONSOLE_ERROR_ALLOWLIST: RegExp[] = [
  // Browsers report missing favicon as a console error on some configurations
  /favicon\.ico/i,

  // today.wisc.edu widget on /today-wisc-edu/ — third-party embed, not our code
  /today\.wisc\.edu/i,

  // YouTube embed noise on /embed-block/ — third-party iframe
  /youtube\.com/i,
  /ytimg\.com/i,

  // Twitter/X embed noise — third-party iframe
  /twitter\.com/i,
  /twimg\.com/i,

  // Vimeo embed noise on /galleries/ — third-party iframe
  /vimeo\.com/i,
  /vimeocdn\.com/i,

  // Google Tag Manager / Analytics loaded by the theme — environmental noise in dev
  /google-analytics\.com/i,
  /googletagmanager\.com/i,

  // Tableau (viz.wisc.edu) requests per-session tempfile layout images that 404 by design
  // while the viz initialises — uw-embed-blocks Tableau embeds on /embed-block/
  /viz\.wisc\.edu/i,

  // Self-signed TLS cert errors that bubble into console on subframe loads
  /net::ERR_CERT/i,
];

/**
 * Registers page error and console-error listeners on `page`.
 * Returns the shared array — push listeners write into it; read it after navigation.
 *
 * Usage:
 *   const errors = collectConsoleErrors(page);
 *   await page.goto('/some-path');
 *   expect(filterAllowed(errors)).toEqual([]);
 */
export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];

  page.on('pageerror', (err) => {
    errors.push(`[pageerror] ${err.message}`);
  });

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;

    // Resource-load failures ("Failed to load resource: ... 404") carry no URL in their text,
    // which makes them impossible to allowlist by source. Append the location so third-party
    // failures can be targeted precisely instead of being blanket-ignored.
    const url = msg.location()?.url;
    errors.push(`[console.error] ${msg.text()}${url ? ` (${url})` : ''}`);
  });

  return errors;
}

/**
 * Returns only the errors that are NOT covered by CONSOLE_ERROR_ALLOWLIST.
 */
export function filterAllowed(errors: string[]): string[] {
  return errors.filter((err) => !CONSOLE_ERROR_ALLOWLIST.some((pattern) => pattern.test(err)));
}
