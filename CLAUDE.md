# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Playwright end-to-end test suite that exercises a **live, running WordPress site** built with the `uw-theme-blocks` plugin and UW Theme 2.0. This repo contains no application code — it drives a real site over HTTP. The site under test defaults to `https://theme-and-core-testing.test` (a local `.test` host with a self-signed cert; `ignoreHTTPSErrors` is on).

The parent plugin lives at the repo root (`../../../`) with its own `CLAUDE.md`; this suite validates that plugin's blocks as rendered on a real site.

## Commands

```bash
npm install                 # Install Playwright + deps (also run: npx playwright install)
npm test                    # Run all projects (setup → frontend + admin)
npm run test:frontend       # Frontend project only (unauthenticated)
npm run test:admin          # Admin project only (runs setup dependency first)
npm run test:smoke          # Just the dynamic smoke suite
npm run test:headed         # Headed browser
npm run test:debug          # Playwright inspector
npm run test:ui             # Playwright UI mode
npm run test:report         # Open the last HTML report
npm run login               # Run only the auth setup project (refresh .auth/admin.json)
```

Run a single test file or title:
```bash
npx playwright test tests/frontend/blocks/tabs.spec.ts
npx playwright test -g "URL hash equals clicked tab"
```

## Setup

1. Copy `.env.example` to `.env` and set `WP_URL`, `WP_ADMIN_USER`, `WP_ADMIN_PASS`.
2. The target WordPress site must be **running and reachable** — `global-setup.ts` does a health check and aborts the whole run if the site is down.
3. `.env`, `.auth/`, and `.content-inventory.json` are gitignored (secrets + generated state).

## Architecture

### Three Playwright projects (`playwright.config.ts`)

- **`setup`** — runs `tests/setup/auth.setup.ts`, logs in via `wp-login.php`, and saves cookies to `.auth/admin.json`.
- **`frontend`** — unauthenticated (empty `storageState`), so no admin bar and no login cost. Most tests live here.
- **`admin`** — `dependencies: ['setup']`; loads `.auth/admin.json`. Tests the logged-in `wp-admin` surface.

### Content inventory (global setup → dynamic tests)

`global-setup.ts` runs once before all tests. It calls the WordPress REST API (`/wp-json/wp/v2/{pages,posts,uw_staff,uw_event}`, paginated via `x-wp-total`) and writes every page/post/staff/event URL to `.content-inventory.json`. Missing custom post types (404) are skipped gracefully.

`tests/frontend/smoke.spec.ts` reads that inventory synchronously (`utils/inventory.ts`) and **generates one smoke test per content item** in a `for` loop — asserting 200 status, non-empty `<title>`, a visible `h1`, theme landmarks (`header#header`, `footer#footer`, `#main`), and no unexpected console errors. This means the smoke coverage scales automatically with the site's content; there is no hardcoded page list.

### Console error gating

`utils/console-errors.ts` — `collectConsoleErrors(page)` attaches `pageerror`/`console.error` listeners and returns a live array; `filterAllowed()` removes entries matching `CONSOLE_ERROR_ALLOWLIST` (favicon, third-party embeds like YouTube/Vimeo/Twitter/today.wisc.edu, GTM/analytics, self-signed cert noise). Tests assert `filterAllowed(errors)` is empty. **When a legitimate third-party source produces console noise, add a commented regex to the allowlist** rather than loosening the assertion.

### Credential gating

`utils/env.ts` loads `.env` via dotenv and exposes `hasAdminCreds()`, which returns false for missing or placeholder values (`asdf`, `admin`, `password`, `''`). The auth setup and every admin test **skip gracefully** (not fail) when real credentials are absent — the setup still writes an empty `storageState` so the admin project can load.

### Block functional tests (`tests/frontend/blocks/`)

Each interactive block (accordion, tabs, hero-carousel, back-to-top) has a spec targeting a **specific fixture page** on the site (e.g. `/accordion-block/`, `/uw-tabs/`). Every spec:

- Opens with a `beforeEach` that navigates to the page and asserts the block's `[data-wp-interactive="..."]` wrapper exists, failing fast with "plugin may be deactivated" if not.
- Documents its selectors in a top-of-file comment block ("Selector source of truth verified <date>") — these mirror the plugin's `render.php`/`view.js`. When block markup changes upstream, update both the selectors and that comment.
- Tests the WordPress Interactivity API behavior: ARIA state (`aria-expanded`, `aria-selected`, `aria-current`), URL hash sync, `sessionStorage` persistence, keyboard nav, and deep-linking.

**Interactivity API gotcha:** navigating to a same-origin URL that only differs by hash does not trigger a full page load, so `data-wp-init` callbacks don't re-fire. Deep-link tests first `goto('/')` (or another page) to force a genuine reload before navigating to `PAGE#hash`. Pages often have multiple instances of the same block sharing hash/tablink values — scope assertions to `.first()`.
