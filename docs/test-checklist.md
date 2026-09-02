# Test review checklist

A complete inventory of what this suite asserts, for manual review. Work through each row and ask:
**does this test what I actually expect, and what is it missing?**

Totals: **194 tests** — 192 run, 2 skip without admin credentials.
Generated at the state of commit `318dc69`. Regenerate the list with:

```bash
npx playwright test --list
```

Legend: ☐ not yet reviewed · each row is one test.

---

## 1. Generated suites

These scale automatically with site content — there is no hardcoded list.

### `frontend/smoke.spec.ts` — 47 tests (one per content item)

☐ **One test per page/post/staff/event/archive** discovered via the REST API in `global-setup.ts`.

Each asserts: HTTP 200 · non-empty `<title>` · first `h1` visible · `header#header` and `footer#footer`
visible · `#main` attached · no unexpected console errors · then a soft axe scan (never fails).

**Review questions**
- Is "200 + h1 + landmarks" the right bar for a smoke test, or should it assert more?
- Console errors are gated by `CONSOLE_ERROR_ALLOWLIST` in `utils/console-errors.ts`. Are the
  allowlisted sources (favicon, YouTube, Vimeo, Twitter, today.wisc.edu, GTM, `viz.wisc.edu`,
  `ERR_CERT`) all legitimately third-party?
- **Known gap:** no assertion on HTTP response headers, canonical URLs, meta description, or Open Graph tags.
- **Known gap:** 404 and search-results pages are not in the REST inventory, so neither is covered.

### `frontend/selector-drift.spec.ts` — 57 tests

☐ **19 selector-literal checks** — every selector in `utils/selectors.ts` still appears in the
plugin's `build/<block>/render.php`.
☐ **6 src-vs-build identity checks** — `src/` has not drifted from the `build/` the site serves.

Skips entirely when `PLUGIN_PATH` is unset.

**Review questions**
- **Known gap:** only `uw-theme-blocks` is covered. Selectors for `uw-people`,
  `uw-events-gutenberg` and `uw-embed-blocks` use the `dom()` helper, carry no source literal, and
  are silently not drift-checked.
- Should `view.js` be drift-checked too, not just `render.php`?

---

## 2. Block functional tests

### `blocks/accordion.spec.ts` — `/accordion-block/`
☐ (a) toggle: starts collapsed, click opens, click again closes
☐ (b) URL hash is set after opening an accordion
☐ (c) `sessionStorage` persists open state across navigation (same tab)
☐ (d) expand-all opens all triggers; collapse-all closes all

**Gaps to consider:** no keyboard-only operation test; no test that the hash *deep-links* into an
open accordion on load; no multi-group interaction test.

### `blocks/tabs.spec.ts` — `/uw-tabs/`
☐ (a) initial state: first tab selected, exactly one visible panel
☐ (b) clicking second tab switches selection and panel visibility
☐ (c) URL hash equals the clicked tab's `data-tablink`
☐ (d) deep-link: navigating with a hash activates the matching tab
☐ (e) keyboard `ArrowRight` advances selection

**Gaps to consider:** `ArrowLeft`, `Home`/`End`, and wrap-around at the last tab are untested.

### `blocks/hero-carousel.spec.ts` — `/uw-hero-carousel/`
☐ (a) live region reads "Viewing slide 1 of"
☐ (b) next advances to slide 2; prev returns to slide 1
☐ (c) clicking dot 2 sets `aria-current` and updates the live region

**Gaps to consider:** wrap-around past the last slide; keyboard operation; no autoplay exists to test.

### `blocks/back-to-top.spec.ts` — `/back-to-top/`
☐ link is visible with `href="#main"`
☐ click scrolls to top and sets the URL hash to `#main`

### `blocks/story-slider.spec.ts` — `/uw-story-slider/`
☐ (a) initialises on slide 1 with prev disabled
☐ (b) exactly one slide is non-`inert` after init
☐ (c) next advances the live region and enables prev
☐ (d) prev returns to slide 1 and disables itself
☐ (e) each slider with navigation renders either number-control or dot buttons

**Gaps to consider:** the last-slide state (next disabled) is never asserted; scroll-driven slide
changes (dragging/swiping the container) are untested.

### `blocks/uw-link.spec.ts` — `/uw-link/`
☐ (a) every link has an `href`, a `target` and visible text
☐ (b) all three arrow variants render their distinguishing markup
☐ (c) link text is wrapped in `.uw-link-text-wrapper` > `.uw-link-text`

**Note:** `no-arrow` emits **no class** by design, so it is selected by exclusion.
**Gaps to consider:** `opensInNewTab` → `target="_blank"` is accepted but never asserted as
correlated with the attribute; no `rel="noopener"` check on external links.

### `blocks/group-of-links.spec.ts` — `/group-of-links/`
☐ (a) renders as a list with list-item children
☐ (b) inline `grid-template-columns` is present on every group
☐ (c) child links use the `li` wrapper, not `div`

**Gaps to consider:** the column *count* is not asserted against the `columns` attribute — only that
a grid style exists. Patterns use 1, 2 and 3 columns.

### `blocks/quote.spec.ts` — `/uw-quote/`
☐ (a) every quote renders a `blockquote`
☐ (b) both block styles are present on the fixture page
☐ (c) quote icon renders for pullquote but not for blockquote
☐ (d) forced font size differs between the two styles (1.5rem vs 1.125rem)
☐ (e) citation renders inside `.uw-quote-bottom-container` when present

**Gaps to consider:** the default (unstyled) variant also renders the icon — asserted only
indirectly; `alignment` attribute is untested.

### `blocks/today-wisc.spec.ts` — `/today-wisc-edu/`
☐ (a) wrapper renders even when the upstream feed is empty
☐ (b) events group under month headings with an accessible list
☐ (c) each event has a date and a titled link

**⚠️ (b) and (c) SKIP when `events.wisc.edu` returns nothing** — a third-party outage must not fail
the suite. Confirm you are happy with that trade-off; it means these can silently stop covering anything.

### `blocks/featured-post.spec.ts` — `/uw-featured-post/`
☐ (a) post template is a `div`, not core's default `ul`
☐ (b) posts render as `article`, not core's default `li`
☐ (c) each featured article has a heading and a link

**Why it matters:** this is a regex rewrite of core markup in `filters-and-actions.php` — exactly
what breaks on a WordPress core upgrade.

### `blocks/events-list.spec.ts` — `/uw-events-list/`
☐ (a) renders a list of events with titles linking to `/event/` pages
☐ (b) each event exposes a machine-readable ISO `datetime`
☐ (c) date badge shows month and day

**Gaps to consider:** ordering (chronological?), the empty state, and the count limit are untested.

### `blocks/event-details.spec.ts` — `/event/*`
☐ (a) marker comment is emitted on the single event page
☐ (b) event details render with a machine-readable time
☐ (c) event heading is present and non-empty
☐ (d) category footer links back to the archive

**Note:** a *marker block* — `render.php` emits only an HTML comment; the template renders the content.

### `blocks/profile-details.spec.ts` — `/staff/*`
☐ (a) marker comment is emitted on every staff profile (all 3)
☐ (b) profile renders a name heading, image and info groups
☐ (c) profile image has meaningful alt text
☐ (d) contact email renders as a `mailto:` link

**Note:** the template renders **two** `.uw-people-image` blocks (mobile + desktop) with one hidden
by CSS — assertions scope to the visible one.
**Gaps to consider:** pronouns, title and other info-group fields are not individually asserted.

### `blocks/people-listing.spec.ts` — `/uw-people-listing/` + 5 variants
☐ (a) wrapper renders with a parseable `data-attributes` payload
☐ (b) client-side app hydrates and renders people with profile links
☐ (c) × 6 — each colour variant page renders and hydrates

**Note:** renders **client-side**; auto-retrying matchers are mandatory.
**Gaps to consider:** filtering UI, column counts, card style, and the `listType` query are untested.

### `blocks/embeds.spec.ts` — `/embed-block/`
☐ (a) every embed renders core figure markup with a provider class
☐ (b) × 7 — ArcGIS, Box, Google file, Kaltura, Qualtrics, REDCap, Tableau each resolve to an iframe
☐ (c) Kaltura keeps its dedicated provider slug and an accessible iframe title
☐ (d) responsive aspect-ratio wrapper is applied

**Note:** these are `core/embed` **variations** plus oEmbed providers, not standalone blocks. Six of
seven share `is-provider-embed-handler`, so tests discriminate on **iframe src host**.
**Gaps to consider:** only Kaltura's iframe title is checked — the other six are not asserted to have
accessible names. Editor-side URL pattern matching is untested (that is the variation's real job).

---

## 3. Snapshots — `blocks/snapshots.spec.ts` (22 tests, 45 baselines)

Each captures an **ARIA snapshot** (`.aria.yml`, accessibility tree) plus an **element-scoped pixel
screenshot** (`.png`), and runs a soft axe scan of that state.

☐ accordion — collapsed, first-open, all-expanded
☐ tabs — first-selected, second-selected
☐ hero carousel — slide 1, slide 2
☐ back-to-top — default
☐ story slider — slide 1, slide 2
☐ uw-link — circle-arrow, plain-arrow, no-arrow (3 tests)
☐ group-of-links — default grid
☐ quote — pullquote, blockquote
☐ featured post — filtered article markup
☐ events list — default
☐ people listing — hydrated
☐ profile details — single staff profile
☐ event details — single event
☐ embeds — 7 providers (**ARIA only**, no pixels: remote iframe content)

**Deliberately not snapshotted:** `uw-today-wisc` (live feed changes daily — would churn every run).

**Review questions**
- Baselines are platform-suffixed (`-frontend-darwin`). CI on Linux will need its own set.
- Only one viewport (1280×800) is captured. **No mobile snapshots exist.**

---

## 4. Accessibility

☐ Soft axe scan (WCAG 2.0/2.1 A + AA) on **all 47 smoke pages** and **every snapshot state** — 75 scans.
☐ Results land in `a11y-report.json` and as per-test annotations.

**These never fail the build**, by design. Current findings include `color-contrast` (~176 nodes),
`aria-allowed-attr`, `aria-required-children`, `aria-prohibited-attr` and `link-name`.

**Review questions**
- Should any rule be promoted to a hard failure for specific pages?
- **Nobody has triaged the existing violations** — are they content-authoring issues or plugin bugs?
- Axe results are **not fully deterministic** across runs (lazy-loaded imagery shifts counts).

---

## 5. Admin + setup

☐ `setup/auth.setup.ts` — logs in via `wp-login.php`, saves storage state. Skips without credentials.
☐ `admin/login.spec.ts` — admin dashboard renders (`#wpadminbar`, `#adminmenu`, "Dashboard" heading).

**Known gap — the whole editor surface.** Nothing verifies that blocks can be *inserted*, configured
or saved in wp-admin. That is planned separately.

---

## 6. Cross-cutting gaps

☐ **One viewport only** (1280×800) — no mobile or tablet coverage anywhere.
☐ **One browser only** (Chromium) — no Firefox or WebKit projects.
☐ **No editor-side testing** — block registration, inserter presence, attribute controls, save/reload.
☐ **No performance budget** — no assertions on page weight or load time.
☐ **No link checking** — internal links are never followed to confirm they resolve.
☐ **No `group-with-visibility` coverage** — deliberate; deprecated compat shim.
☐ **Drift check covers one plugin** of four.
