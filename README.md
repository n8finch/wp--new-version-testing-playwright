# wp-testing-e2e

Playwright end-to-end tests for the **UW Theme 2.0** WordPress ecosystem.

This repo contains no application code. It drives a **real, running WordPress site** over HTTP and
asserts that the theme and its block plugins render and behave correctly.

---

## Requirements

- **Node.js 18+** and npm
- A **running WordPress site** with UW Theme 2.0 active. The suite aborts immediately if the site is
  unreachable — there is nothing to test without it.
- Optional: a local checkout of the `uw-theme-blocks` plugin, to enable the selector drift check.

## Install

```bash
npm install
npx playwright install     # download browser binaries (once per machine)
```

## Configure

Copy the example env file and fill it in:

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
|---|---|---|
| `WP_URL` | yes | Base URL of the site under test. Defaults to `https://theme-and-core-testing.test`. |
| `WP_ADMIN_USER` | no | WordPress admin username. Admin tests **skip** without it — they do not fail. |
| `WP_ADMIN_PASS` | no | Admin password. Same skip behaviour. |
| `PLUGIN_PATH` | no | Path to your `uw-theme-blocks` checkout. Enables the selector drift check, which skips when unset. |

Placeholder credentials (`admin`, `password`, `asdf`, empty) are treated as *absent*, so you cannot
accidentally run admin tests against a half-configured environment.

### Running against a local site

The default target is a local `.test` host with a self-signed certificate. `ignoreHTTPSErrors` is on
and cert warnings are filtered from console-error assertions, so no extra setup is needed:

```bash
WP_URL=https://your-local-site.test npm test
```

### Running against a hosted test site

Point `WP_URL` at any reachable environment. Nothing is written to the site — every frontend test is
read-only and unauthenticated.

```bash
WP_URL=https://staging.example.wisc.edu npm test
```

> Do **not** point this at production. Admin tests log in, and the a11y and snapshot passes generate
> real traffic across every page in the site's REST inventory.

---

## Terminology

| Term | What it means here |
|---|---|
| **Smoke test** | A shallow check that a page loads and is not broken: HTTP 200, non-empty `<title>`, a visible `h1`, theme landmarks present, no unexpected console errors. Breadth, not depth. One is generated per content item automatically. |
| **Functional / block test** | A deep check of one block's *behaviour* on a fixture page — clicking, keyboard navigation, ARIA state, URL hash sync, `sessionStorage` persistence. |
| **a11y (accessibility) check** | A scan by [axe](https://github.com/dequelabs/axe-core) for WCAG 2.0/2.1 A and AA violations. Here it is a **soft check**: it reports and annotates but never fails a test. |
| **Soft check** | A check that records findings without failing the run. Used where findings are usually content-authoring issues rather than code regressions. |
| **ARIA snapshot** | A YAML capture of the accessibility tree for an element. Catches *semantic* regressions and survives visual churn. |
| **Screenshot / visual snapshot** | A PNG baseline compared pixel-by-pixel. Catches *visual* regressions that ARIA snapshots cannot see. |
| **Content inventory** | A generated list of every page, post, staff member and event on the site, discovered via the WordPress REST API before the run starts. Smoke coverage is built from it. |
| **Fixture page** | A page on the site authored specifically to exercise one block, e.g. `/accordion-block/`. |
| **Selector drift** | When block markup changes upstream and the selectors the tests rely on silently stop matching. A dedicated check guards against this. |
| **Project** (Playwright) | A named group of tests with shared settings. This suite has three: `setup`, `frontend`, `admin`. |

---

## Commands

| Command | What it does |
|---|---|
| `npm test` | Everything: auth setup, then the frontend and admin projects. |
| `npm run test:frontend` | Frontend only — unauthenticated, no login cost, no admin bar. Most tests live here. |
| `npm run test:admin` | Admin only. Runs the login setup first; skips if credentials are absent. |
| `npm run test:smoke` | The generated per-page smoke suite (plus its a11y scans). |
| `npm run test:snapshots` | ARIA + screenshot snapshots for every block state. |
| `npm run test:drift` | Selector drift check only. Requires `PLUGIN_PATH`. |
| `npm run update-snapshots` | Regenerate all snapshot baselines. See below. |
| `npm run login` | Refresh the saved admin session in `.auth/admin.json`. |
| `npm run test:headed` | Run with a visible browser. |
| `npm run test:debug` | Open the Playwright Inspector and step through. |
| `npm run test:ui` | Playwright UI mode — best for exploring failures interactively. |
| `npm run test:report` | Open the HTML report from the last run. |

Run a single file or a single test by name:

```bash
npx playwright test tests/frontend/blocks/tabs.spec.ts
npx playwright test -g "URL hash equals clicked tab"
```

### Updating screenshots

Screenshot baselines live in `tests/frontend/blocks/snapshots.spec.ts-snapshots/` and are committed.
Regenerate them when a visual change is **intentional**:

```bash
npm run update-snapshots
```

Then **review the diff before committing** — that diff is the entire safety net. If a baseline
changed and you cannot explain why, treat it as a real regression rather than updating it away.

Notes:

- Baselines are platform-suffixed (`…-frontend-darwin.png`). A CI runner on Linux generates its own
  set; do not expect macOS baselines to match there.
- Screenshots are scoped to the **block element**, not the whole page, so unrelated content edits
  elsewhere on a fixture page will not invalidate them.
- ARIA snapshots (`.aria.yml`) regenerate with the same command and are worth reading directly —
  they diff cleanly and describe exactly what changed semantically.

### Reading the accessibility report

Every run writes `a11y-report.json` (gitignored) and prints a summary:

```
[a11y] 3 distinct rule(s) violated across 10/55 scans. Full report: a11y-report.json
[a11y] top findings:
  critical: aria-valid-attr-value (1 nodes, 1 pages)
  serious: color-contrast (220 nodes, 6 pages)
  serious: link-name (6 nodes, 3 pages)
```

The report groups violations by rule, sorted by impact, listing the affected URLs. Individual
violations also appear as annotations on each test in the HTML report (`npm run test:report`).

**These never fail the build.** That is deliberate: most findings on a live content site are
authoring issues, and failing on them would make the suite useless as a code-regression signal.

---

## What is covered

### Blocks

The site symlinks four plugins from a shared `uw-mark/` directory. **Every in-scope block has
functional tests and snapshots** — 23 of 24, with the 24th deliberately out of scope (see below).

**Coverage key:** ✅ functional tests + snapshots · ⚠️ covered with caveats · ➖ out of scope

| Plugin | Block | Fixture page | Coverage | Notes |
|---|---|---|---|---|
| `uw-theme-blocks` | `uw-accordion` | `/accordion-block/` | ✅ | toggle, URL hash, `sessionStorage`, expand/collapse-all |
| `uw-theme-blocks` | `uw-accordion-group` | `/accordion-block/` | ✅ | group controls, disabled states |
| `uw-theme-blocks` | `uw-tabbed-content` | `/uw-tabs/` | ✅ | selection, hash sync, deep-link, keyboard nav |
| `uw-theme-blocks` | `uw-tabbed-content-tab` | `/uw-tabs/` | ✅ | panel visibility via `hidden` |
| `uw-theme-blocks` | `uw-hero-carousel` | `/uw-hero-carousel/` | ✅ | live region, next/prev, dots, `aria-current` |
| `uw-theme-blocks` | `uw-back-to-top` | `/back-to-top/` | ✅ | anchor target, scroll behaviour |
| `uw-theme-blocks` | `uw-story-slider` | `/uw-story-slider/` | ✅ | live region, disabled end-states, `inert` slides, control variants |
| `uw-theme-blocks` | `uw-link` | `/uw-link/` | ✅ | all three arrow variants, href/target, text structure |
| `uw-theme-blocks` | `group-of-links` | `/group-of-links/` | ✅ | list semantics, grid columns, `li` child wrappers |
| `uw-theme-blocks` | `uw-quote` | `/uw-quote/` | ✅ | pullquote vs blockquote, icon rule, forced font size, citation |
| `uw-theme-blocks` | `uw-query-featured-post` | `/uw-featured-post/` | ✅ | asserts the regex filter turned `ul`/`li` into `div`/`article` |
| `uw-theme-blocks` | `uw-today-wisc` | `/today-wisc-edu/` | ⚠️ | renders from a live `events.wisc.edu` feed; content assertions **skip** on upstream outage rather than fail |
| `uw-theme-blocks` | `group-with-visibility` | — | ➖ | deprecated compat shim — see below |
| `uw-people` | `uw-people-listing` | `/uw-people-listing/` + 5 variants | ✅ | client-side hydration, profile links, all colour variants |
| `uw-people` | `uw-profile-details` | `/staff/*` | ✅ | marker block — comment + template-rendered profile, image alt, mailto |
| `uw-events-gutenberg` | `uw-events-list` | `/uw-events-list/` | ✅ | list semantics, event links, ISO `datetime`, date badge |
| `uw-events-gutenberg` | `uw-events` | `/event/*` | ✅ | marker block — comment + event details, `time`, category footer |
| `uw-embed-blocks` | `uw-arcgis-embed` | `/embed-block/` | ✅ | resolves to an `experience.arcgis.com` iframe |
| `uw-embed-blocks` | `uw-box-embed` | `/embed-block/` | ✅ | `uwmadison.app.box.com` |
| `uw-embed-blocks` | `uw-google-file-embed` | `/embed-block/` | ✅ | docs/drive/calendar `google.com` |
| `uw-embed-blocks` | `uw-kaltura-embed` | `/embed-block/` | ✅ | dedicated provider slug, iframe title, aspect-ratio classes |
| `uw-embed-blocks` | `uw-qualtrics-embed` | `/embed-block/` | ✅ | `uwmadison.co1.qualtrics.com` |
| `uw-embed-blocks` | `uw-redcap-embed` | `/embed-block/` | ✅ | `redcap.wisc.edu` |
| `uw-embed-blocks` | `uw-tableau-embed` | `/embed-block/` | ✅ | `viz.wisc.edu` |

`uw-theme-to-gutenberg-converter` is also symlinked but is migration tooling and registers no
frontend blocks.

#### Two block shapes worth knowing about

Not every "block" has a `render.php` with a `wp-block-*` wrapper. Two patterns need different tests:

- **Marker blocks** (`uw-profile-details`, `uw-events`) — `render.php` emits *only* an HTML comment
  (`<!-- Content from the UW Profile Details Block -->`). The visible content is rendered by the
  plugin's template around that marker. Tests assert the comment is in page source **and** that the
  template output rendered.
- **Core variations** (`uw-query-featured-post`, all seven `uw-embed-blocks`) — these register
  variations of `core/query` / `core/embed` plus server-side filters or oEmbed providers. They emit
  **core** markup, so tests target that. Note that six of the seven embed providers share the
  generic `is-provider-embed-handler` class, so the reliable discriminator is the **iframe src host**,
  not the provider class.

#### Deliberately not tested

**`group-with-visibility`** is excluded on purpose. It is not a feature — it is a one-way
deprecation shim for legacy content:

- The `hidden` attribute is UW's own addition to `core/group`; WordPress Core has no such attribute.
- The editor control only appears on groups that **already** have `hidden` set, so it is invisible on
  new content.
- The toggle can only be switched **off** — `onChange` acts only when the value is `false`, which
  deletes the attribute and migrates that block to Core's native **Hide blocks** feature.
- The block ships a warning Notice pointing authors at the Core replacement.

The only frontend behaviour is a PHP filter (`filters-and-actions.php:10`) that suppresses rendering
of legacy `hidden: true` groups. Testing it would mean testing a custom implementation that is being
actively retired, and would require authoring throwaway legacy content to do so. Core's own block
visibility is Core's responsibility, not this suite's.

### UW Theme 2.0 features

Beyond individual blocks, every page in the content inventory is checked for:

- **Theme landmarks** — `header#header`, `footer#footer` and `#main` present and visible. This is the
  main structural contract between the theme and the plugins.
- **Template rendering across post types** — pages, posts, the `uw_staff` and `uw_event` custom post
  types, and the events archive all render with a visible `h1` and a non-empty `<title>`.
- **Console cleanliness** — no unexpected JavaScript errors. Known third-party noise (YouTube, Vimeo,
  Twitter, `today.wisc.edu`, analytics, self-signed certs) is allowlisted in
  `utils/console-errors.ts` with a comment explaining each entry.
- **WordPress Interactivity API integration** — the theme's blocks use `data-wp-interactive` stores
  for state. Tests assert real ARIA state, URL hash sync and `sessionStorage` persistence rather
  than internal store values.
- **Accessibility** — a WCAG 2.0/2.1 A + AA scan of every page, plus post-interaction states.
- **Block markup contract** — the selector drift check verifies the plugin source still emits the
  markup the tests depend on, and that `src/` and `build/` have not diverged.

---

## How it works

- **`global-setup.ts`** health-checks the site, then paginates the WordPress REST API to write every
  page/post/staff/event URL into `.content-inventory.json`. Missing post types are skipped, not
  fatal.
- **`tests/frontend/smoke.spec.ts`** reads that inventory and generates one test per content item, so
  smoke coverage scales with the site automatically — there is no hardcoded page list.
- **`global-teardown.ts`** consolidates the a11y records into `a11y-report.json`.

Three Playwright projects:

| Project | Auth | Purpose |
|---|---|---|
| `setup` | — | Logs in and saves cookies to `.auth/admin.json`. |
| `frontend` | none (explicitly empty) | Everything public-facing. No admin bar, no login cost. |
| `admin` | `.auth/admin.json` | The logged-in `wp-admin` surface. Depends on `setup`. |

### Generated and ignored

`.env`, `.auth/`, `.content-inventory.json`, `.a11y/`, `a11y-report.json`, `test-results/` and
`playwright-report/` are all gitignored. Snapshot baselines **are** committed.

---

## Troubleshooting

| Symptom | Cause |
|---|---|
| Run aborts before any test | The site is unreachable. Check `WP_URL` and that WordPress is running. |
| Block tests fail with *"plugin may be deactivated"* | The block wrapper is missing from the fixture page — the plugin is off, or the page was edited. |
| Drift check skipped | `PLUGIN_PATH` is unset. Expected on machines without the plugin checkout. |
| Drift check reports `src/` differs from `build/` | Someone edited `src/` without rebuilding. The site serves `build/`, so it is rendering stale markup. Run `npm run build` in the plugin. |
| Admin tests skipped | No real credentials in `.env`. Expected, and intentional. |
| Screenshots fail on a different OS | Baselines are platform-specific. Regenerate on that platform. |
