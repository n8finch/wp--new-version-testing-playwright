/**
 * Single source of truth for the selectors the block specs depend on.
 *
 * Every entry pairs the CSS selector used against the live DOM (`css`) with a literal
 * substring that must appear in the block's source (`literal`), plus the file it came from.
 * `tests/frontend/selector-drift.spec.ts` walks these and fails by name when upstream markup
 * changes — replacing the old hand-maintained "verified <date>" comment convention.
 *
 * Source: /Users/admin/Desktop/hello/uw-mark/uw-theme-blocks (see PLUGIN_PATH in .env)
 */

export interface Selector {
  /** CSS selector for Playwright locators. */
  css: string;
  /** Literal that must be present in `build/<block>/<file>`. */
  literal: string;
  /** Block directory name under build/ and src/. */
  block: string;
  /** File within the block directory. */
  file: string;
}

/** Curried helper: bind a block+file, then declare selectors against it. */
const from =
  (block: string, file: string) =>
  (css: string, literal: string): Selector => ({ css, literal, block, file });

const accordionGroup = from('uw-accordion-group', 'render.php');
const accordion = from('uw-accordion', 'render.php');
const tabs = from('uw-tabbed-content', 'render.php');
const tabPanel = from('uw-tabbed-content-tab', 'render.php');
const carousel = from('uw-hero-carousel', 'render.php');
const backToTop = from('uw-back-to-top', 'render.php');

export const ACCORDION = {
  groupWrapper: accordionGroup(
    '[data-wp-interactive="uw-accordion-group"]',
    'data-wp-interactive="uw-accordion-group"',
  ),
  expandAll: accordionGroup('button.accordions-expand', 'class="accordions-expand"'),
  collapseAll: accordionGroup('button.accordions-collapse', 'class="accordions-collapse"'),
  trigger: accordion('button.accordion-trigger', 'class="accordion-trigger"'),
  bodyWrapper: accordion('.accordion-body-wrapper[role="region"]', 'class="accordion-body-wrapper"'),
  /** Region ids are `sect-<uuid>`; specs read the real id off the trigger's aria-controls. */
  regionIdPrefix: accordion('[id^="sect-"]', 'aria-controls="sect-'),
} as const;

export const TABS = {
  wrapper: tabs('[data-wp-interactive="uw-tabbed-content"]', 'data-wp-interactive="uw-tabbed-content"'),
  list: tabs('.uw-tabs__list[role="tablist"]', 'class="uw-tabs__list" role="tablist"'),
  tab: tabs('button.uw-tabs__list-item[role="tab"]', 'class="uw-tabs__list-item"'),
  /** Rendered as data-wp-bind--data-tabLink; HTML attribute names are case-insensitive. */
  tabLinkAttr: tabs('[data-tablink]', 'data-wp-bind--data-tabLink'),
  activeClass: tabs('.tab-active', 'data-wp-class--tab-active'),
  panel: tabPanel('.uw-tabs__content[role="tabpanel"]', 'class="uw-tabs__content'),
  /** Panels ship with `hidden`; the Interactivity API removes it from the active one. */
  panelHiddenBinding: tabPanel('.uw-tabs__content[hidden]', 'data-wp-bind--hidden'),
} as const;

export const HERO_CAROUSEL = {
  wrapper: carousel('[data-wp-interactive="uw-hero-carousel"]', 'data-wp-interactive="uw-hero-carousel"'),
  liveRegion: carousel(
    '.screen-reader-text[aria-live="polite"]',
    'class="screen-reader-text" aria-live="polite"',
  ),
  liveRegionText: carousel('', 'Viewing slide'),
  nextButton: carousel('button[aria-label="go to next slide"]', 'aria-label="go to next slide"'),
  prevButton: carousel('button[aria-label="go to previous slide"]', 'aria-label="go to previous slide"'),
  /** Dot labels are "Go to slide N"; specs build the full label per index. */
  dotLabelPrefix: carousel('button[aria-label^="Go to slide "]', 'aria-label="Go to slide '),
  dotCurrentBinding: carousel('[aria-current="true"]', 'data-wp-bind--aria-current'),
} as const;

export const BACK_TO_TOP = {
  link: backToTop('a.back-to-top-link', 'class="back-to-top-link"'),
  href: backToTop('a.back-to-top-link[href="#main"]', 'href="#main"'),
} as const;

const GROUPS = { ACCORDION, TABS, HERO_CAROUSEL, BACK_TO_TOP };

/** Every declared selector, flattened, for the drift check to iterate. */
export function allSelectors(): Array<Selector & { group: string; name: string }> {
  return Object.entries(GROUPS).flatMap(([group, entries]) =>
    Object.entries(entries).map(([name, sel]) => ({ ...(sel as Selector), group, name })),
  );
}

/** Distinct `<block>/<file>` pairs referenced above, for the src-vs-build identity check. */
export function contractFiles(): Array<{ block: string; file: string }> {
  const seen = new Map<string, { block: string; file: string }>();
  for (const { block, file } of allSelectors()) {
    seen.set(`${block}/${file}`, { block, file });
  }
  return [...seen.values()];
}
