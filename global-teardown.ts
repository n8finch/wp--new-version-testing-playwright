/**
 * Consolidates the per-test axe records written by `utils/a11y.ts` into a single
 * `a11y-report.json` at the repo root, then clears the raw directory.
 *
 * Runs after every suite. Writes a report even when there are zero violations, so the
 * file is always current rather than a stale artefact of the last run that had findings.
 */

import fs from 'fs';
import path from 'path';
import { A11Y_RAW_DIR, A11Y_REPORT_PATH, type A11yRecord } from './utils/a11y';

interface RuleSummary {
  id: string;
  impact: string | null;
  help: string;
  helpUrl: string;
  totalNodes: number;
  pages: string[];
}

async function globalTeardown() {
  if (!fs.existsSync(A11Y_RAW_DIR)) return;

  const records: A11yRecord[] = fs
    .readdirSync(A11Y_RAW_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(A11Y_RAW_DIR, f), 'utf-8')) as A11yRecord);

  if (records.length === 0) return;

  const byRule = new Map<string, RuleSummary>();
  for (const record of records) {
    for (const v of record.violations) {
      const entry = byRule.get(v.id) ?? {
        id: v.id,
        impact: v.impact,
        help: v.help,
        helpUrl: v.helpUrl,
        totalNodes: 0,
        pages: [],
      };
      entry.totalNodes += v.nodeCount;
      if (!entry.pages.includes(record.url)) entry.pages.push(record.url);
      byRule.set(v.id, entry);
    }
  }

  const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor'];
  const rules = [...byRule.values()].sort((a, b) => {
    const rank =
      IMPACT_ORDER.indexOf(a.impact ?? 'minor') - IMPACT_ORDER.indexOf(b.impact ?? 'minor');
    return rank !== 0 ? rank : b.totalNodes - a.totalNodes;
  });

  const scansWithViolations = records.filter((r) => r.violations.length > 0).length;

  fs.writeFileSync(
    A11Y_REPORT_PATH,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        scans: records.length,
        scansWithViolations,
        distinctRules: rules.length,
        totalViolationNodes: rules.reduce((sum, r) => sum + r.totalNodes, 0),
        rules,
        scanDetail: records
          .filter((r) => r.violations.length > 0)
          .sort((a, b) => a.url.localeCompare(b.url)),
      },
      null,
      2,
    ),
  );

  fs.rmSync(A11Y_RAW_DIR, { recursive: true, force: true });

  const summary = rules
    .slice(0, 5)
    .map((r) => `  ${r.impact ?? '?'}: ${r.id} (${r.totalNodes} nodes, ${r.pages.length} pages)`)
    .join('\n');

  console.log(
    `\n[a11y] ${rules.length} distinct rule(s) violated across ${scansWithViolations}/${records.length} scans. ` +
      `Full report: ${path.relative(process.cwd(), A11Y_REPORT_PATH)}` +
      (summary ? `\n[a11y] top findings:\n${summary}` : ''),
  );
}

export default globalTeardown;
