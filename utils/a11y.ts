/**
 * Soft accessibility checks via Deque's axe engine (@axe-core/playwright).
 *
 * These NEVER fail a test. Accessibility findings on a live content site are largely
 * authoring issues rather than code regressions, so failing the suite on them would make
 * the suite useless as a code-regression signal. Instead each violation becomes a test
 * annotation (visible in the HTML report) and is written to `.a11y/raw/`, which
 * `global-teardown.ts` consolidates into `a11y-report.json`.
 *
 * If you later want a *hard* gate, do it on a specific rule id for a specific page —
 * do not turn this helper into a failing assertion.
 */

import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import fs from 'fs';
import path from 'path';

export const A11Y_DIR = path.resolve(__dirname, '../.a11y');
export const A11Y_RAW_DIR = path.join(A11Y_DIR, 'raw');
export const A11Y_REPORT_PATH = path.resolve(__dirname, '../a11y-report.json');

/** WCAG 2.0/2.1 A and AA — the levels UW-Madison sites are held to. */
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export interface A11yViolation {
  id: string;
  impact: string | null;
  help: string;
  helpUrl: string;
  nodeCount: number;
  /** First few offending selectors, for triage without opening the full report. */
  sampleTargets: string[];
}

export interface A11yRecord {
  testTitle: string;
  testId: string;
  file: string;
  /** Which state of the page was scanned, e.g. 'initial' or 'accordion-open'. */
  state: string;
  url: string;
  violations: A11yViolation[];
}

function slug(value: string): string {
  return value.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 80);
}

/**
 * Scan the page's CURRENT state with axe and record any violations.
 *
 * @param state  Label for the state under test — call this more than once per test to cover
 *               post-interaction states (accordion open, tab switched, slide advanced).
 */
export async function softAxeCheck(page: Page, testInfo: TestInfo, state = 'initial'): Promise<void> {
  try {
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();

    const violations: A11yViolation[] = results.violations.map((v) => ({
      id: v.id,
      impact: v.impact ?? null,
      help: v.help,
      helpUrl: v.helpUrl,
      nodeCount: v.nodes.length,
      sampleTargets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
    }));

    for (const v of violations) {
      testInfo.annotations.push({
        type: `a11y:${v.impact ?? 'unknown'}`,
        description: `[${state}] ${v.id} — ${v.help} (${v.nodeCount} node${v.nodeCount === 1 ? '' : 's'}) ${v.helpUrl}`,
      });
    }

    const record: A11yRecord = {
      testTitle: testInfo.title,
      testId: testInfo.testId,
      file: path.relative(process.cwd(), testInfo.file),
      state,
      url: page.url(),
      violations,
    };

    fs.mkdirSync(A11Y_RAW_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(A11Y_RAW_DIR, `${slug(testInfo.testId)}--${slug(state)}.json`),
      JSON.stringify(record),
    );
  } catch (err) {
    // A soft check must never take a test down — not even when axe itself fails.
    testInfo.annotations.push({
      type: 'a11y:error',
      description: `[${state}] axe could not run: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
}
