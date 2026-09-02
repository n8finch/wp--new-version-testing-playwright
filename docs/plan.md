# Plan: anchor the e2e suite to real plugin source, and cover every block

## Context

`wp-testing-e2e` drives a live WordPress site whose plugins are **symlinked** from
`/Users/admin/Desktop/hello/uw-mark/` into `theme-and-core-testing/wp-content/plugins/`.
The suite's four block specs each carry a hand-written header comment —
`Selector source of truth verified 2026-07-15` — listing the CSS/ARIA selectors they depend on.

Two problems follow from that convention:

1. **The source was documented as unreachable.** `CLAUDE.md:9` claims the plugin lives at
   `../../../`, which is wrong. The real path is `uw-mark/uw-theme-blocks/`, reachable on this
   machine. Anyone re-verifying a selector comment currently has nowhere to look.
2. **"Verified <date>" is a promise nothing enforces.** When upstream markup changes, the specs
   fail with an opaque timeout and the comment silently becomes a lie. Worse: WordPress registers
   blocks from `build/`, not `src/` — an edit to `src/` without `npm run build` serves stale markup
   while the source reads correct. (`src` mtime is 2026-05-26; `build` is 2026-05-07. They happen
   to be byte-identical for all six tested `render.php` files today.)

Separately, only **6 of 13** uw-theme-blocks blocks have functional specs. `uw-story-slider` is the
last block with a `data-wp-interactive` namespace and no test at all.

Outcome: selectors become a single enforced contract instead of a comment, and block coverage goes
from 6/13 to 11/13 with the two genuinely-blocked blocks documented rather than faked.

---

## Part 1 — Correct and document the source path

**`CLAUDE.md:9`** — replace the `../../../` claim with the symlink reality:

> The plugins under test are symlinked into the site from `/Users/admin/Desktop/hello/uw-mark/`:
> `uw-theme-blocks`, `uw-people`, `uw-events-gutenberg`, `uw-theme-to-gutenberg-converter`.
> This suite's charter is **`uw-theme-blocks`**. WordPress registers blocks from that plugin's
> `build/` directory, so `build/<block>/render.php` — not `src/` — is what the site actually serves.

**`CLAUDE.md:65`** — replace the "verified `<date>`" convention with a pointer to the enforced
selector module from Part 2, and record the per-block mapping:

| Spec | Markup source | Behavior source |
|---|---|---|
| `accordion.spec.ts` | `uw-accordion-group/render.php`, `uw-accordion/render.php` | both blocks' `view.js` |
| `tabs.spec.ts` | `uw-tabbed-content/render.php`, `uw-tabbed-content-tab/render.php` | `uw-tabbed-content/view.js` + `store.js` |
| `hero-carousel.spec.ts` | `uw-hero-carousel/render.php` | `uw-hero-carousel/view.js` |
| `back-to-top.spec.ts` | `uw-back-to-top/render.php` | none — static anchor, no `view.js` |

**`.env.example`** — add `PLUGIN_PATH=/Users/admin/Desktop/hello/uw-mark/uw-theme-blocks`.

---

## Part 2 — Make selectors an enforced contract

### `utils/plugin-source.ts` (new)

Mirror the gating idiom already in **`utils/env.ts`** (`hasAdminCreds()` → tests *skip*, never fail,
when a dependency is absent). Export:

- `PLUGIN_PATH` — from `process.env.PLUGIN_PATH`, loaded by the existing dotenv call in `utils/env.ts`.
- `hasPluginSource()` — true only when `PLUGIN_PATH` is set **and** `<PLUGIN_PATH>/build` exists.
- `readBuiltFile(block, file)` — returns `build/<block>/<file>` contents.
- `readSrcFile(block, file)` — same for `src/`.

### `utils/selectors.ts` (new)

Single exported table keyed by block, each entry naming the source file it came from:

```ts
export const SELECTORS = {
  accordionGroup: {
    block: 'uw-accordion-group',
    wrapper: '[data-wp-interactive="uw-accordion-group"]',
    expandAll: 'button.accordions-expand',
    collapseAll: 'button.accordions-collapse',
  },
  // …
} as const;
```

The four existing specs then **import these constants instead of hardcoding strings**, and their
header comments shrink to a one-line pointer. Mechanical but it is the whole point — one definition,
consumed by both the browser tests and the drift check.

### `tests/frontend/selector-drift.spec.ts` (new)

For each entry in `SELECTORS`:

1. `test.skip(!hasPluginSource(), …)` — graceful skip, matching the admin-test precedent.
2. Assert every selector's distinguishing literal (class name, `data-wp-interactive` value,
   `aria-label` text, `id` prefix) appears in that block's `build/<block>/render.php`.
3. Assert `src/<block>/render.php` is byte-identical to `build/<block>/render.php`, failing with
   *"src/ has drifted from build/ — run `npm run build` in uw-theme-blocks"*. This is the stale-build
   trap called out in Context.

Placed under `tests/frontend/` so it needs **no `playwright.config.ts` change** — the existing
`frontend` project's `testMatch` picks it up. It never opens a page. Tradeoff: it inherits
`global-setup.ts`'s site health check, so it cannot run while the site is down.

---

## Part 3 — Block coverage

### Phase 1 — uw-theme-blocks (this branch)

> **Grounding from `research-pocs-learning/uw-theme-mcp`** (its `data/blocks.json` +
> `data/patterns.json` catalog 24 blocks and 51 patterns across the ecosystem). Findings that change
> the specs below:
>
> - **`uw-link` is the most-used block in the ecosystem** — 62 instances across 21 patterns. All
>   three arrow variants occur in real content (`circle-arrow` default 40x, `plain-arrow` 14x,
>   `no-arrow` 8x) and `inGroupOfLinks: true` 28x. Raise its priority: a regression here surfaces on
>   many pages at once.
> - **`uw-story-slider` `controlOptions` defaults to `'numbers'`, not `'dots'`** — so `.number-control`
>   is the common path and dot buttons are the exception. Detect the variant from the DOM as planned.
> - **`group-of-links` `columns` takes 1, 2 (default) and 3** in real patterns — cover more than the default.
> - **`uw-quote` styles are never set in any pattern** (`className` omitted in both uses). The
>   `is-style-pullquote` / `is-style-blockquote` variants exist in `block.json` but only appear if
>   authored directly on `/uw-quote/`. Confirm against the live DOM before writing style-conditional
>   assertions.
> - **`uw-query-featured-post` is confirmed present** in 3 patterns ("Featured post with large image /
>   small image / no image") as a `core/query` namespace variation, matching the `/featured/` and
>   `/2026/02/06/featured-post-*` fixture content.
> - **Out of scope, newly visible:** `uw-embed-blocks` contributes 7 more blocks to the ecosystem but
>   is **not** symlinked into the test site's `wp-content/plugins/`, so it is not installed and cannot
>   be tested here.


Each new spec follows the established shape in `tests/frontend/blocks/`: a `beforeEach` that
navigates and asserts the wrapper exists with the *"plugin may be deactivated"* message, then
behavior assertions.

**`story-slider.spec.ts` → `/uw-story-slider/`** — the priority; last uncovered interactive namespace.
Source: `uw-story-slider/render.php`, `view.js`.
- Live region `.screen-reader-text[aria-live="polite"]` reads `Viewing slide 1 of N` — same shape as
  the hero-carousel spec, so mirror that spec's assertions.
- Prev button `disabled` on slide 1 (`state.noPrevSlide`); next `disabled` on the last slide. Note
  these **do not wrap**, unlike `updateSlides`' modulo arithmetic suggests — the disabled bindings
  gate it.
- Nav renders only when `totalSlides > 1`; dots render only when `controlOptions === 'dots'`,
  otherwise a `.number-control`. **Detect the variant from the DOM**; do not assume.
- `carouselInit` sets `inert` on every non-current slide — assert exactly one slide lacks `inert`.
- **Flakiness warning:** `updateSlides` calls `scrollIntoView({behavior:'smooth'})` and a scroll
  listener debounces back into `currentSlide` (40ms) with a 50ms throttle on the class update. Use
  auto-retrying matchers / `expect.poll`, as `back-to-top.spec.ts` already does for smooth scroll.

**`featured-post.spec.ts` → `/uw-featured-post/`** — highest-value non-interactive test. The
`uw_query_featured_post_render_article_wrapper` filter (`includes/filters-and-actions.php:73-112`)
rewrites core's query-loop markup by regex. Assert the post-template wrapper is `div.wp-block-post-template`
and **not** `ul`, and that items are `article.wp-block-post` and **not** `li`. A regex filter over
core HTML is exactly the thing that breaks on a WordPress upgrade.

**`group-of-links.spec.ts` → `/group-of-links/`** — renders `<ul>` with an inline
`grid-template-columns` style built from the `columns` attribute; child `uw-link`s render as `<li>`
(`inGroupOfLinks`). Assert list semantics, `li` children, and that the inline grid style is present.

**`uw-link.spec.ts` → `/uw-link/`** — three arrow variants drive different markup:
`circle-arrow` → `.uw-link-arrow-before` / `.uw-link-arrow-after`; `plain-arrow` →
`.uw-plain-arrow-after`; `no-arrow` → neither. Always `.uw-link-text-wrapper` > `.uw-link-text`.
Assert `target` is `_blank` or `_self` and that every link has an `href`.

**`quote.spec.ts` → `/uw-quote/`** — two styles: `is-style-pullquote` and `is-style-blockquote`.
The quote-mark `svg.uw-quote-icon` renders for pullquote **and** for the default (no-style) case, but
**not** for blockquote. Assert `<blockquote>` always present, `<cite>` only when `includeCitation`,
and the icon's presence tracks the style class.

> Wrapper classes (`wp-block-uw-blocks-uw-quote` etc.) derive from `block.json` `name` fields.
> Confirm each against the live DOM before relying on it — prefer the semantic/behavioral selectors
> above where a choice exists.

### Phase 2 — sibling plugins (staged; do not start until phase 1 lands)

Widens the suite's charter beyond uw-theme-blocks, so it gets its own branch and a `CLAUDE.md`
scope update. Fixture pages already exist in the inventory:

- **uw-people** → `uw-people-listing` (`/uw-people-listing/` + 5 colour variants),
  `uw-profile-details` (`/staff/goins-matt/`, `/staff/klinner-jenna/`, `/staff/valdez-jose/`).
  Blocks live in `uw-people/blocks/`, built to `uw-people/build/`.
- **uw-events-gutenberg** → `uw-events`, `uw-events-list` (`/uw-events-list/`, `/events/`,
  `/event/*` — 6 events). Source in `uw-events-gutenberg/src/`.

`utils/plugin-source.ts` will need a second path var per plugin.

### Blocked — documented, not tested

Record both in `CLAUDE.md` under a "Known coverage gaps" heading:

- **`group-with-visibility`** — RESOLVED as out of scope, not blocked. `filter_hidden_blocks`
  (`filters-and-actions.php:10-17`) suppresses legacy `hidden: true` groups, but the block is a
  one-way deprecation shim steering authors to WordPress Core's native Hide blocks feature. Zero of
  the 51 patterns set `"hidden":true`. Not tested by decision.
- **`uw-today-wisc`** — `render.php` does a server-side `wp_remote_get` against
  `https://events.wisc.edu`, cached in a 30-minute transient. Asserting live event content is
  inherently flaky and network-dependent. `/today-wisc-edu/` is already smoke-covered and
  `today.wisc.edu` is already in `CONSOLE_ERROR_ALLOWLIST` (`utils/console-errors.ts:11`). Needs a
  decision on stubbing before a functional spec is worth writing.

---

## Part 4 — Accessibility + snapshots (landed, outside the original plan)

Added at the user's request after Part 2:

- **`utils/a11y.ts`** — `softAxeCheck()` runs axe (WCAG 2.0/2.1 A+AA) against the page's current
  state. Never fails: violations become test annotations plus records under `.a11y/raw/`.
- **`global-teardown.ts`** — consolidates those into `a11y-report.json`, grouped by rule and sorted
  by impact, and prints a top-5 summary. Wired via `globalTeardown` in the config.
- **Wired into all 47 smoke tests** and into every snapshot state.
- **`tests/frontend/blocks/snapshots.spec.ts`** — 8 states across the 4 tested blocks, each capturing
  an ARIA snapshot (`.aria.yml`) and an element-scoped pixel screenshot (`.png`). 16 baselines,
  verified stable across 3 consecutive runs.
- **Scripts** — `test:snapshots`, `test:drift`, `update-snapshots`.

Known caveat: axe results are not perfectly deterministic across runs — an `image-alt` finding
appeared in one run and not the next, most likely lazy-loaded imagery. Treat the report as a triage
aid, not an exact diff target.

Still open from this part: smoke-page snapshots. ARIA snapshots of all 47 content pages were **not**
added — full-page trees on a content testbed churn on every content edit, which would train people to
regenerate baselines blindly. Easy to add if wanted.

---

## Part 5 — Full block coverage (landed)

After `uw-embed-blocks` was installed, coverage went from 6 to **23 of 24 blocks**. Nine new specs:
`story-slider`, `uw-link`, `group-of-links`, `quote`, `today-wisc`, `featured-post`, `events-list`,
`people-listing`, `embeds`, plus `profile-details` and `event-details`. Snapshot states grew from 8
to 22; the drift contract from 28 to 57 assertions.

Corrections found while implementing — each was an assumption that probing disproved:

- **`no-arrow` is never emitted as a class.** `uw-link/render.php` excludes it explicitly
  (`if ($arrow && 'no-arrow' !== $arrow)`), so that variant is a bare wrapper selected by exclusion.
- **`uw-people-listing` renders client-side.** The server emits an empty wrapper; a JS app mounts
  `.people-app`. A bare `locator.count()` races hydration — auto-retrying matchers are mandatory.
- **All seven embed providers have content.** The earlier "not installed / no fixtures" conclusion was
  wrong twice over: six of seven render under the generic `is-provider-embed-handler` class, so a
  class-based probe missed them. Discriminate on iframe src host.
- **`uw-profile-details` and `uw-events` are marker blocks**, not missing coverage. Their `render.php`
  emits only an HTML comment, which a class-based probe cannot see.
- **`uw-quote` styles DO exist on the fixture page**, despite appearing in no pattern — the earlier
  MCP-derived doubt was resolved by probing the live DOM.
- **`console-errors.ts` could not target resource 404s** — their console text carries no URL. The
  collector now appends `msg.location().url`, which made it possible to allowlist Tableau's
  by-design session tempfile 404s precisely instead of blanket-ignoring 404s.

No remaining blockers. `group-with-visibility` was initially listed as blocked, but on inspection it
is a deprecated one-way compat shim: its editor control only appears on content that already has the
legacy `hidden` attribute, the toggle can only be switched off, and doing so deletes the attribute to
migrate the block to WordPress Core's native Hide blocks feature. Testing a custom implementation
that is being retired has no value, so it is deliberately out of scope rather than pending a fixture.

---

## Verification

1. **Drift check in isolation** — `npx playwright test tests/frontend/selector-drift.spec.ts`.
   Expect all pass. Then confirm it actually bites: temporarily rename a class in
   `uw-theme-blocks/build/uw-quote/render.php`, re-run, confirm a *named* failure (not a timeout),
   and revert.
2. **Stale-build arm** — temporarily edit `src/uw-quote/render.php` only; confirm the
   src↔build identity assertion fails with the `npm run build` message; revert.
3. **No regression in existing specs** — `npm run test:frontend`. The four refactored specs must
   still pass unchanged in behavior after switching to `utils/selectors.ts`.
4. **New specs** — run each individually first
   (`npx playwright test tests/frontend/blocks/story-slider.spec.ts`), since fixture-page structure
   is unconfirmed. Story-slider especially: run it **3+ times** to shake out smooth-scroll flake
   before considering it done.
5. **Full suite** — `npm test`. Smoke coverage (47 items) must stay green; admin tests skip cleanly.
6. **Skip path** — unset `PLUGIN_PATH` and re-run; the drift spec must *skip*, not fail.

## Notes

- Working tree is clean; branch `playwright-e2e-suite` is **4 commits ahead of `origin/main` and
  unpushed**. Decide whether to push before or after this work.
- The plugin repo is on branch `update/reduce-margin-for-accordions-1331`, whose recent commits touch
  accordion transitions and tablet breakpoints — the same block the last test run exercised. Worth a
  `git status` there before trusting a drift-check result.
