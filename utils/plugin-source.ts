import fs from 'fs';
import path from 'path';
import { PLUGIN_PATH } from './env';

export { PLUGIN_PATH };

/**
 * True only when PLUGIN_PATH points at a real uw-theme-blocks checkout that has been built.
 *
 * Mirrors the gating idiom in `env.ts` (`hasAdminCreds`): consumers **skip** rather than fail
 * when the plugin source is not reachable, so the suite still runs on a machine that only has
 * the site and not the plugin repo.
 */
export function hasPluginSource(): boolean {
  return PLUGIN_PATH !== '' && fs.existsSync(path.join(PLUGIN_PATH, 'build'));
}

/** Path to a file under the plugin's `build/` — what WordPress actually registers and serves. */
export function builtPath(block: string, file: string): string {
  return path.join(PLUGIN_PATH, 'build', block, file);
}

/** Path to a file under the plugin's `src/` — what a developer edits. */
export function srcPath(block: string, file: string): string {
  return path.join(PLUGIN_PATH, 'src', block, file);
}

export function readBuiltFile(block: string, file: string): string {
  return fs.readFileSync(builtPath(block, file), 'utf-8');
}

export function readSrcFile(block: string, file: string): string {
  return fs.readFileSync(srcPath(block, file), 'utf-8');
}
