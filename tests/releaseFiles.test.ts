import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import {
  createRelease,
  deleteRelease,
  InvalidSlugError,
  listReleases,
  readRelease,
  ReleaseConflictError,
  ReleaseNotFoundError,
  ReleaseValidationError,
  updateRelease,
} from '../src/lib/releaseFiles';

const BODY = `## Highlights

- A delta cache for the parser.

\`\`\`ts
const releases = await parseChangelogDir('./.changeset');
\`\`\`
`;

let workDir: string;
const originalDir = process.env.CHANGELOOM_RELEASES_DIR;

function frontmatter(overrides: Record<string, unknown> = {}) {
  return {
    package: 'changeloom-core',
    version: '3.0.0',
    releaseDate: '2026-11-20',
    title: 'Streaming parser beta',
    summary: 'Opt-in beta.',
    labels: ['feature'],
    changes: [{ type: 'feature', description: 'Added the streaming parser.' }],
    ...overrides,
  };
}

beforeEach(() => {
  workDir = mkdtempSync(path.join(tmpdir(), 'changeloom-releases-'));
  process.env.CHANGELOOM_RELEASES_DIR = workDir;
});

afterEach(() => {
  rmSync(workDir, { recursive: true, force: true });
  if (originalDir === undefined) delete process.env.CHANGELOOM_RELEASES_DIR;
  else process.env.CHANGELOOM_RELEASES_DIR = originalDir;
});

describe('release files', () => {
  it('creates a Markdown file and reads it back', () => {
    const created = createRelease({ frontmatter: frontmatter(), body: BODY });
    expect(created.slug).toBe('changeloom-core-3.0.0');

    const filePath = path.join(workDir, 'changeloom-core-3.0.0.md');
    const raw = readFileSync(filePath, 'utf8');
    expect(raw).toContain('package: changeloom-core');
    expect(raw).toContain('## Highlights');

    const reread = readRelease('changeloom-core-3.0.0');
    expect(reread?.version).toBe('3.0.0');
    expect(reread?.body).toContain('delta cache');
    expect(listReleases()).toHaveLength(1);
  });

  it('preserves the Markdown body byte-for-byte when only frontmatter changes', () => {
    createRelease({ frontmatter: frontmatter(), body: BODY });
    const filePath = path.join(workDir, 'changeloom-core-3.0.0.md');
    const before = matter(readFileSync(filePath, 'utf8')).content;

    updateRelease({
      slug: 'changeloom-core-3.0.0',
      frontmatter: frontmatter({ title: 'Streaming parser, second cut' }),
    });

    const after = matter(readFileSync(filePath, 'utf8')).content;
    expect(after).toBe(before);
    expect(after).toContain('```ts');
    expect(readRelease('changeloom-core-3.0.0')?.title).toBe('Streaming parser, second cut');
  });

  it('renames the file when the version changes and keeps the body', () => {
    createRelease({ frontmatter: frontmatter(), body: BODY });
    const before = matter(
      readFileSync(path.join(workDir, 'changeloom-core-3.0.0.md'), 'utf8'),
    ).content;

    const updated = updateRelease({
      slug: 'changeloom-core-3.0.0',
      frontmatter: frontmatter({ version: '3.0.1' }),
    });

    expect(updated.slug).toBe('changeloom-core-3.0.1');
    expect(readdirSync(workDir)).toEqual(['changeloom-core-3.0.1.md']);
    expect(matter(readFileSync(path.join(workDir, 'changeloom-core-3.0.1.md'), 'utf8')).content).toBe(
      before,
    );
  });

  it('writes a new body only when one is supplied', () => {
    createRelease({ frontmatter: frontmatter(), body: BODY });
    updateRelease({ slug: 'changeloom-core-3.0.0', frontmatter: frontmatter(), body: '## New\n' });
    expect(readRelease('changeloom-core-3.0.0')?.body.trim()).toBe('## New');
  });

  it('refuses to create a duplicate package + version', () => {
    createRelease({ frontmatter: frontmatter(), body: BODY });
    expect(() => createRelease({ frontmatter: frontmatter(), body: BODY })).toThrow(
      ReleaseConflictError,
    );
  });

  it('rejects invalid frontmatter without writing a file', () => {
    expect(() =>
      createRelease({ frontmatter: frontmatter({ version: 'not-semver' }), body: BODY }),
    ).toThrow(ReleaseValidationError);
    expect(readdirSync(workDir)).toHaveLength(0);
  });

  it('leaves the file untouched when an update fails validation', () => {
    createRelease({ frontmatter: frontmatter(), body: BODY });
    const filePath = path.join(workDir, 'changeloom-core-3.0.0.md');
    const before = readFileSync(filePath, 'utf8');

    expect(() =>
      updateRelease({
        slug: 'changeloom-core-3.0.0',
        frontmatter: frontmatter({ labels: [] }),
      }),
    ).toThrow(ReleaseValidationError);

    expect(readFileSync(filePath, 'utf8')).toBe(before);
  });

  it('reports a missing release instead of creating one on update', () => {
    expect(() => updateRelease({ slug: 'changeloom-core-9.9.9', frontmatter: frontmatter() })).toThrow(
      ReleaseNotFoundError,
    );
  });

  it('deletes a release file and reports a second delete as missing', () => {
    createRelease({ frontmatter: frontmatter(), body: BODY });
    expect(deleteRelease('changeloom-core-3.0.0')).toBe(true);
    expect(readdirSync(workDir)).toHaveLength(0);
    expect(deleteRelease('changeloom-core-3.0.0')).toBe(false);
  });

  it('rejects slug traversal', () => {
    expect(() => readRelease('../../package')).toThrow(InvalidSlugError);
    expect(() => deleteRelease('../secrets')).toThrow(InvalidSlugError);
  });

  it('does not leave temporary files behind', () => {
    createRelease({ frontmatter: frontmatter(), body: BODY });
    updateRelease({ slug: 'changeloom-core-3.0.0', frontmatter: frontmatter({ title: 'Renamed' }) });
    expect(readdirSync(workDir).some((name) => name.endsWith('.tmp'))).toBe(false);
  });

  it('survives a hand-written file whose date is a YAML timestamp', () => {
    writeFileSync(
      path.join(workDir, 'changeloom-cli-1.0.0.md'),
      `---\npackage: changeloom-cli\nversion: 1.0.0\nreleaseDate: 2026-07-21\ntitle: CLI 1.0\nlabels:\n  - feature\n---\n\nBody.\n`,
      'utf8',
    );
    const record = readRelease('changeloom-cli-1.0.0');
    expect(record?.releaseDate).toBe('2026-07-21');
    expect(record?.changes).toEqual([]);
  });
});
