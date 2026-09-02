import { defineConfig } from '@playwright/test';
import { WP_URL } from './utils/env';

export default defineConfig({
  globalSetup: require.resolve('./global-setup'),
  globalTeardown: require.resolve('./global-teardown'),

  testDir: './tests',
  testMatch: ['tests/setup/**', 'tests/frontend/**', 'tests/admin/**'],

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  timeout: 30_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      // Live content site: allow a little antialiasing/font-rendering noise rather than
      // chasing single-pixel diffs. Animations off so Interactivity API transitions settle.
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
      scale: 'css',
    },
  },

  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],

  use: {
    baseURL: WP_URL,
    ignoreHTTPSErrors: true,
    headless: true,
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'setup',
      testMatch: 'tests/setup/**/*.ts',
    },
    {
      name: 'frontend',
      testMatch: 'tests/frontend/**/*.spec.ts',
      use: {
        // Explicitly unauthenticated — no admin bar, no login cost
        storageState: { cookies: [], origins: [] },
      },
    },
    {
      name: 'admin',
      testMatch: 'tests/admin/**/*.spec.ts',
      dependencies: ['setup'],
      use: {
        storageState: '.auth/admin.json',
      },
    },
  ],
});
