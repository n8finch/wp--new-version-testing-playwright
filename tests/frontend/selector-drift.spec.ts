/**
 * Selector drift check — enforces the contract in `utils/selectors.ts` against the plugin
 * source WordPress actually serves.
 *
 * This is a pure filesystem test; it never opens a page. It replaces the hand-maintained
 * "Selector source of truth verified <date>" comments, which nothing enforced: when upstream
 * markup changed, the block specs failed with an opaque locator timeout instead of naming
 * the selector that moved.
 *
 * Skips (never fails) when PLUGIN_PATH is unset or the checkout has no build/ — same graceful
 * gating the admin tests use for missing credentials.
 */

import { test, expect } from '@playwright/test';
import fs from 'fs';
import { allSelectors, contractFiles } from '../../utils/selectors';
import {
  PLUGIN_PATH,
  builtPath,
  hasPluginSource,
  readBuiltFile,
  srcPath,
} from '../../utils/plugin-source';

test.describe('selector drift', () => {
  test.skip(
    !hasPluginSource(),
    'PLUGIN_PATH is unset or has no build/ directory — set it in .env to enable the drift check.',
  );

  test.describe('declared selectors still exist in build/', () => {
    for (const sel of allSelectors()) {
      test(`${sel.group}.${sel.name} → ${sel.block}/${sel.file}`, () => {
        const source = readBuiltFile(sel.block, sel.file);
        expect(
          source,
          `Selector ${sel.group}.${sel.name} expects \`${sel.literal}\` in ` +
            `${builtPath(sel.block, sel.file)}, but it is not there. ` +
            'Upstream markup changed — update utils/selectors.ts and the spec that uses it.',
        ).toContain(sel.literal);
      });
    }
  });

  test.describe('src/ matches build/', () => {
    for (const { block, file } of contractFiles()) {
      test(`${block}/${file}`, () => {
        const built = builtPath(block, file);
        const source = srcPath(block, file);

        expect(fs.existsSync(source), `Missing ${source}`).toBe(true);
        expect(fs.existsSync(built), `Missing ${built}`).toBe(true);

        expect(
          fs.readFileSync(source, 'utf-8'),
          `src/${block}/${file} has drifted from build/${block}/${file}. ` +
            `The site serves build/, so it is currently rendering stale markup. ` +
            `Run \`npm run build\` in ${PLUGIN_PATH}.`,
        ).toBe(fs.readFileSync(built, 'utf-8'));
      });
    }
  });
});
