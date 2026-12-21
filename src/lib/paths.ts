import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Filesystem locations for the file-backed release corpus.
 *
 * The corpus lives at `<project root>/src/content/releases` (the Astro content
 * collection directory). CHANGELOOM_RELEASES_DIR overrides it, which the test suite
 * uses to write into a throwaway directory.
 */

export function projectRoot(): string {
  let current = process.cwd();
  for (let depth = 0; depth < 8; depth += 1) {
    if (existsSync(path.join(current, 'package.json'))) return current;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

export function releasesDir(): string {
  const override = process.env.CHANGELOOM_RELEASES_DIR?.trim();
  if (override) return path.resolve(override);
  return path.join(projectRoot(), 'src', 'content', 'releases');
}
