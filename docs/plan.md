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

- **`group-with-visibility`** — `filter_hidden_blocks` (`filters-and-actions.php:10-17`) returns `''`
  when `attrs.hidden` is true. No `render.php`. Asserting *absence* on an existing page proves
  nothing without a fixture containing known sentinel text inside a hidden group. **Needs a
  purpose-built page authored on `theme-and-core-testing.test`** before it can be tested honestly.
- **`uw-today-wisc`** — `render.php` does a server-side `wp_remote_get` against
  `https://events.wisc.edu`, cached in a 30-minute transient. Asserting live event content is
  inherently flaky and network-dependent. `/today-wisc-edu/` is already smoke-covered and
  `today.wisc.edu` is already in `CONSOLE_ERROR_ALLOWLIST` (`utils/console-errors.ts:11`). Needs a
  decision on stubbing before a functional spec is worth writing.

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
