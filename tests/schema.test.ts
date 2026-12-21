import { describe, expect, it } from 'vitest';
import { isIsoDate, isValidSemver, parseReleaseFrontmatter, releaseSchema } from '../src/lib/schema';

const valid = {
  package: 'changeloom-core',
  version: '2.1.0',
  releaseDate: '2026-10-14',
  title: 'Incremental parsing and a friendlier diff',
  summary: 'A delta cache makes re-parsing cheap.',
  labels: ['feature', 'fix'],
  changes: [
    { type: 'feature', description: 'Added a delta cache.' },
    { type: 'fix', description: 'Fixed a cache write race.' },
  ],
};

describe('release schema', () => {
  it('accepts a valid release', () => {
    const result = parseReleaseFrontmatter(valid);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.labels).toEqual(['feature', 'fix']);
      expect(result.data.changes).toHaveLength(2);
    }
  });

  it('defaults changes to an empty list', () => {
    const { changes, ...withoutChanges } = valid;
    const parsed = releaseSchema.parse(withoutChanges);
    expect(parsed.changes).toEqual([]);
    expect(changes).toHaveLength(2);
  });

  it('rejects a non-semver version with a field error', () => {
    const result = parseReleaseFrontmatter({ ...valid, version: '2.1' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.version).toMatch(/semver/);
  });

  it('rejects a release with no labels', () => {
    const result = parseReleaseFrontmatter({ ...valid, labels: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.labels).toMatch(/at least one label/);
  });

  it('rejects an impossible calendar date', () => {
    expect(isIsoDate('2026-02-31')).toBe(false);
    expect(isIsoDate('2026-02-25')).toBe(true);
    const result = parseReleaseFrontmatter({ ...valid, releaseDate: '2026-02-31' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.releaseDate).toMatch(/calendar date/);
  });

  it('normalises a YAML date object to an ISO date string', () => {
    const result = parseReleaseFrontmatter({ ...valid, releaseDate: new Date('2026-02-25T00:00:00Z') });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.releaseDate).toBe('2026-02-25');
  });

  it('rejects an unknown label', () => {
    const result = parseReleaseFrontmatter({ ...valid, labels: ['feature', 'chore'] });
    expect(result.ok).toBe(false);
  });

  it('rejects an uppercase package name', () => {
    const result = parseReleaseFrontmatter({ ...valid, package: 'Changeloom-Core' });
    expect(result.ok).toBe(false);
  });

  it('rejects a one-character change description', () => {
    const result = parseReleaseFrontmatter({
      ...valid,
      changes: [{ type: 'fix', description: 'x' }],
    });
    expect(result.ok).toBe(false);
  });

  it('knows what a semver looks like', () => {
    expect(isValidSemver('1.0.0')).toBe(true);
    expect(isValidSemver('0.8.0-rc.1')).toBe(true);
    expect(isValidSemver('1.0')).toBe(false);
    expect(isValidSemver('v1.0.0')).toBe(false);
  });
});
