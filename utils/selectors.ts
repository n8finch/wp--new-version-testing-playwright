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
  /** Literal that must be present in `build/<block>/<file>`. Absent = not drift-checked. */
  literal?: string;
  /** Block directory name under build/ and src/. */
  block?: string;
  /** File within the block directory. */
  file?: string;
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
const storySlider = from('uw-story-slider', 'render.php');
const link = from('uw-link', 'render.php');
const groupOfLinks = from('uw-group-of-links', 'render.php');
const quote = from('uw-quote', 'render.php');
const todayWisc = from('uw-today-wisc', 'render.php');

/**
 * Selector with no source backing — used for blocks that live in sibling plugins
 * (uw-people, uw-events-gutenberg, uw-embed-blocks) or that are rendered by a PHP filter
 * rather than a block `render.php`. These are NOT drift-checked; PLUGIN_PATH only points at
 * uw-theme-blocks. Extend `utils/plugin-source.ts` with per-plugin paths to cover them.
 */
const dom = (css: string): Selector => ({ css });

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

export const STORY_SLIDER = {
  wrapper: storySlider('[data-wp-interactive="uw-story-slider"]', 'data-wp-interactive="uw-story-slider"'),
  liveRegion: storySlider('.screen-reader-text[aria-live="polite"]', 'class="screen-reader-text" aria-live="polite"'),
  slidesContainer: storySlider('.slides-container', 'class="slides-container"'),
  nav: storySlider('.carousel-navigation-buttons', 'class="carousel-navigation-buttons"'),
  nextButton: storySlider('button[aria-label="go to next slide"]', 'aria-label="go to next slide"'),
  prevButton: storySlider('button[aria-label="go to previous slide"]', 'aria-label="go to previous slide"'),
  /** Default control style is "numbers" — dots only render when controlOptions === 'dots'. */
  numberControl: storySlider('.number-control', 'class="number-control"'),
  dotButton: storySlider('button[aria-label^="Go to slide "]', 'aria-label="Go to slide '),
} as const;

export const UW_LINK = {
  wrapper: link('.wp-block-uw-blocks-uw-link', 'uw-link-text-wrapper'),
  textWrapper: link('.uw-link-text-wrapper', 'class="uw-link-text-wrapper"'),
  text: link('.uw-link-text', 'class="uw-link-text"'),
  circleArrowBefore: link('.uw-link-arrow-before', 'class="uw-link-arrow-before"'),
  plainArrowAfter: link('.uw-plain-arrow-after', 'uw-plain-arrow-after'),
} as const;

export const GROUP_OF_LINKS = {
  wrapper: groupOfLinks('ul.wp-block-uw-blocks-group-of-links', 'grid-template-columns:'),
  spacingClass: groupOfLinks('[class*="group-of-links-spacing-"]', 'group-of-links-spacing-'),
  /** Children render as <li> because uw-link sets inGroupOfLinks. */
  item: dom('li.wp-block-uw-blocks-uw-link'),
} as const;

export const QUOTE = {
  wrapper: quote('.wp-block-uw-blocks-uw-quote', 'uw-quote-bottom-container'),
  icon: quote('svg.uw-quote-icon', 'class="uw-quote-icon"'),
  iconContainer: quote('.uw-quote-quote-icon-container', 'class="uw-quote-quote-icon-container"'),
  bottom: quote('.uw-quote-bottom-container', 'class="uw-quote-bottom-container"'),
  blockquote: quote('blockquote', '<blockquote>'),
  citation: dom('cite'),
  pullquote: dom('.wp-block-uw-blocks-uw-quote.is-style-pullquote'),
  blockquoteStyle: dom('.wp-block-uw-blocks-uw-quote.is-style-blockquote'),
} as const;

export const TODAY_WISC = {
  wrapper: dom('.wp-block-uw-blocks-uw-today-wisc'),
  month: todayWisc('.uw-event-month', 'class="uw-event-month"'),
  list: todayWisc('ul.uw-events', 'class="uw-events"'),
  item: dom('li.uw-event'),
  date: todayWisc('.uw-event-date', 'class="uw-event-date"'),
  title: todayWisc('.uw-event-title', 'class="uw-event-title"'),
} as const;

/** uw-people plugin — not drift-checked (different PLUGIN_PATH). */
export const PEOPLE_LISTING = {
  wrapper: dom('.wp-block-uw-people-uw-people-listing'),
  attributes: dom('.wp-block-uw-people-uw-people-listing[data-attributes]'),
  /**
   * This block renders CLIENT-SIDE: the server emits an empty wrapper carrying a
   * data-attributes JSON payload, and a JS app mounts `.people-app` into it. Every
   * assertion about people must use auto-retrying matchers — a bare `.count()` will
   * race hydration and see zero.
   */
  app: dom('.people-app'),
  list: dom('.uw-persons-list'),
  person: dom('.uw-person'),
  personName: dom('.person-name'),
  personLink: dom('a[href*="/staff/"]'),
} as const;

/**
 * uw-people / uw-events-gutenberg "marker" blocks. Their render.php emits ONLY an HTML comment
 * (`<!-- Content from the UW Profile Details Block -->`); the surrounding profile/event content is
 * rendered by the plugin's template, not the block. So the block's presence is asserted via the
 * comment in page source, and the rendered output via the classes below.
 */
export const PROFILE_DETAILS = {
  marker: 'Content from the UW Profile Details Block',
  image: dom('.uw-people-image'),
  info: dom('.uw-people-info'),
  title: dom('h1.profile-title'),
  infoGroup: dom('.uw-people-info-group'),
  emailLink: dom('a[href^="mailto:"]'),
} as const;

export const EVENT_DETAILS = {
  marker: 'Content from the UW Events Block',
  details: dom('.event-details'),
  detailsWrapper: dom('.details-image-wrapper'),
  guestName: dom('p.guest-name'),
  time: dom('time[datetime]'),
  footer: dom('.uw-event-entry-footer'),
} as const;

/** uw-events-gutenberg plugin — not drift-checked. */
export const EVENTS_LIST = {
  wrapper: dom('.wp-block-uw-blocks-uw-events-list'),
  list: dom('ul.uw-events__list'),
  item: dom('li.uw-events__list-item'),
  title: dom('a.uw-events__list--title'),
  date: dom('.uw-events__list--date'),
  time: dom('time[datetime]'),
} as const;

/**
 * uw-query-featured-post is a core/query VARIATION rewritten by a PHP filter
 * (uw-theme-blocks/includes/filters-and-actions.php), not a block render.php — so there is no
 * per-block source file to drift-check. The point of the test is that the filter turned core's
 * <ul>/<li> into <div>/<article>.
 */
export const FEATURED_POST = {
  template: dom('div.wp-block-post-template'),
  article: dom('article.wp-block-post'),
  templateAsList: dom('ul.wp-block-post-template'),
  articleAsListItem: dom('li.wp-block-post'),
} as const;

/** uw-embed-blocks registers core/embed variations + oEmbed providers — not drift-checked. */
export const EMBEDS = {
  figure: dom('figure.wp-block-embed'),
  wrapper: dom('.wp-block-embed__wrapper'),
  kaltura: dom('figure.wp-block-embed.is-provider-uw-madison-kaltura-mediaspace'),
} as const;

const GROUPS = {
  ACCORDION,
  TABS,
  HERO_CAROUSEL,
  BACK_TO_TOP,
  STORY_SLIDER,
  UW_LINK,
  GROUP_OF_LINKS,
  QUOTE,
  TODAY_WISC,
};

/** Every declared selector, flattened, for the drift check to iterate. */
export function allSelectors(): Array<
  Required<Pick<Selector, 'literal' | 'block' | 'file'>> & { css: string; group: string; name: string }
> {
  return Object.entries(GROUPS)
    .flatMap(([group, entries]) =>
      Object.entries(entries).map(([name, sel]) => ({ ...(sel as Selector), group, name })),
    )
    .filter(
      (s): s is Required<Pick<Selector, 'literal' | 'block' | 'file'>> & {
        css: string;
        group: string;
        name: string;
      } => Boolean(s.literal && s.block && s.file),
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
