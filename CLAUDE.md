# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Playwright end-to-end test suite that exercises a **live, running WordPress site** built with the `uw-theme-blocks` plugin and UW Theme 2.0. This repo contains no application code — it drives a real site over HTTP. The site under test defaults to `https://theme-and-core-testing.test` (a local `.test` host with a self-signed cert; `ignoreHTTPSErrors` is on).

### Plugins under test

The site's plugins are **symlinked** into `theme-and-core-testing/wp-content/plugins/` from
`/Users/admin/Desktop/hello/uw-mark/`:

| Symlink | Source |
|---|---|
| `uw-theme-blocks` | `uw-mark/uw-theme-blocks` — **this suite's charter** (13 blocks) |
| `uw-people` | `uw-mark/uw-people` |
| `uw-events-gutenberg` | `uw-mark/uw-events-gutenberg` |
| `uw-theme-to-gutenberg-converter` | `uw-mark/uw-theme-to-gutenberg-converter` |

None of the four carry their own `CLAUDE.md`. Guidance for `uw-theme-blocks` lives one level up at
`/Users/admin/Desktop/hello/CLAUDE.md`; in-repo docs are `uw-theme-blocks/readme.md` and
`uw-theme-blocks/uw-theme-blocks-development.md`.

This suite validates `uw-theme-blocks`' blocks as rendered on a real site; the sibling plugins are
currently out of scope (their fixture pages are smoke-covered only).

**WordPress registers blocks from the plugin's `build/` directory, not `src/`** — `includes/register-blocks.php`
reads block metadata out of `build/`. So `build/<block>/render.php` is what the site actually serves.
An edit to `src/` without `npm run build` serves stale markup while the source reads correct.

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

### Accessibility soft checks (`utils/a11y.ts`)

`softAxeCheck(page, testInfo, state)` runs Deque's axe engine (`@axe-core/playwright`) against the
page's **current** state at WCAG 2.0/2.1 A + AA. It **never fails a test** — on a live content site
most findings are authoring issues, not code regressions, so failing on them would destroy the
suite's value as a code signal. Instead each violation becomes a test annotation (visible in the
HTML report) and a record under `.a11y/raw/`.

`global-teardown.ts` consolidates those records into `a11y-report.json` (gitignored) — grouped by
rule, sorted by impact, with the affected URLs — and prints a top-5 summary at the end of the run.

Call it **last** in a test so a slow scan cannot mask a real assertion failure, and call it once per
meaningful state (the snapshot spec scans post-interaction states, not just initial load).
**Do not turn this into a failing assertion.** If you want a hard gate, add a targeted assertion on
one rule id for one page instead.

### Snapshots (`tests/frontend/blocks/snapshots.spec.ts`)

One spec covers every interactive block at every meaningful state, capturing two kinds per state:

- **ARIA snapshot** (`.aria.yml`) — the accessibility tree. Stable against CSS/font/image churn and
  readable in review; catches semantic breakage such as a trigger that stops reporting
  `aria-expanded`. Playwright auto-regexes volatile substrings like dates in alt text.
- **Pixel screenshot** (`.png`) — scoped to the **block element**, never the full page, so unrelated
  content edits elsewhere on the fixture page do not invalidate the baseline.

Baselines live in `tests/frontend/blocks/snapshots.spec.ts-snapshots/` and are platform-suffixed
(`-frontend-darwin`), so a CI runner on Linux will need its own set. Regenerate with
`npm run update-snapshots`.

Kept separate from the behavioural specs on purpose: a snapshot diff should never obscure which
behaviour actually broke.

### Block functional tests (`tests/frontend/blocks/`)

Each block has a spec targeting a **specific fixture page** on the site (e.g. `/accordion-block/`, `/uw-tabs/`). Every in-scope block is covered across four plugins — 23 of 24. The exception is `group-with-visibility`, a deprecated one-way compat shim that migrates legacy content to WordPress Core's native Hide blocks feature; it is **deliberately not tested**, not blocked. Every spec:

- Opens with a `beforeEach` that navigates to the page and asserts the block's `[data-wp-interactive="..."]` wrapper exists, failing fast with "plugin may be deactivated" if not.
- Imports its selectors from **`utils/selectors.ts`** — never inlines selector strings. Each entry
  pairs the CSS selector (`.css`) with a literal that must appear in the plugin source, so one
  definition serves both the browser tests and the drift check.
- Tests the WordPress Interactivity API behavior: ARIA state (`aria-expanded`, `aria-selected`, `aria-current`), URL hash sync, `sessionStorage` persistence, keyboard nav, and deep-linking.

**Interactivity API gotcha:** navigating to a same-origin URL that only differs by hash does not trigger a full page load, so `data-wp-init` callbacks don't re-fire. Deep-link tests first `goto('/')` (or another page) to force a genuine reload before navigating to `PAGE#hash`. Pages often have multiple instances of the same block sharing hash/tablink values — scope assertions to `.first()`.

#### Three block shapes

Not every block has a `render.php` emitting a `wp-block-*` wrapper. Match the test to the shape:

1. **Conventional blocks** — `render.php` emits a wrapper class. Select on that. Drift-checked.
2. **Marker blocks** (`uw-profile-details`, `uw-events`) — `render.php` emits *only* an HTML comment;
   the plugin template renders the visible content around it. Assert the comment via `page.content()`
   **and** the template output.
3. **Core variations** (`uw-query-featured-post`, all `uw-embed-blocks`) — register variations of
   `core/query` / `core/embed` plus PHP filters or oEmbed providers, so they emit **core** markup.
   For embeds, six of seven share `is-provider-embed-handler` — discriminate on the **iframe src
   host**, not the provider class.

Only shape 1 in `uw-theme-blocks` is drift-checked: `PLUGIN_PATH` points at one plugin. Sibling-plugin
selectors use the `dom()` helper in `utils/selectors.ts`, which omits the source literal and is
therefore skipped by the drift check. Add per-plugin paths to `utils/plugin-source.ts` to cover them.

#### Selector source of truth

`utils/selectors.ts` is the single source of truth. Each `Selector` carries the CSS used against the
live DOM, a `literal` that must appear in the block's source, and the `block`/`file` it came from.

`tests/frontend/selector-drift.spec.ts` walks every declared selector and asserts two things against
`PLUGIN_PATH`:

1. the literal is still present in `build/<block>/<file>` — catching upstream markup changes by
   **name** instead of as an opaque locator timeout in some block spec;
2. `src/<block>/<file>` is byte-identical to `build/<block>/<file>` — catching the case where someone
   edited `src/` without running `npm run build`, so the site serves stale markup.

It is a pure filesystem test (never opens a page) and **skips** when `PLUGIN_PATH` is unset, matching
the credential-gating precedent. Adding a selector to `utils/selectors.ts` automatically adds a
drift test for it.

| Spec | Markup (classes, ARIA, ids) | Behavior (hash, sessionStorage, keyboard) |
|---|---|---|
| `accordion.spec.ts` | `uw-accordion-group/render.php`, `uw-accordion/render.php` | `uw-accordion/view.js`, `uw-accordion-group/view.js` |
| `tabs.spec.ts` | `uw-tabbed-content/render.php`, `uw-tabbed-content-tab/render.php` | `uw-tabbed-content/view.js` + `store.js` |
| `hero-carousel.spec.ts` | `uw-hero-carousel/render.php` | `uw-hero-carousel/view.js` |
| `back-to-top.spec.ts` | `uw-back-to-top/render.php` | none — static anchor, no `view.js` |

Set `PLUGIN_PATH` in `.env` to the `uw-theme-blocks` checkout so these are reachable from the suite.
