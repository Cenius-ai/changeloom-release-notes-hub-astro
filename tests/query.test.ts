import { describe, expect, it } from 'vitest';
import {
  compareSemver,
  countLabels,
  filterByLabels,
  parseLabelQuery,
  sortNewestFirst,
  summarisePackages,
  toggleLabel,
  type ReleaseLike,
} from '../src/lib/query';

function release(overrides: Partial<ReleaseLike>): ReleaseLike {
  return {
    slug: 'slug',
    package: 'changeloom-core',
    version: '1.0.0',
    releaseDate: '2026-01-01',
    title: 'Title',
    labels: ['feature'],
    changes: [],
    ...overrides,
  };
}

describe('semver ordering', () => {
  it('compares numeric cores', () => {
    expect(compareSemver('1.2.0', '1.10.0')).toBeLessThan(0);
    expect(compareSemver('2.0.0', '2.0.0')).toBe(0);
    expect(compareSemver('2.1.0', '2.0.9')).toBeGreaterThan(0);
  });

  it('sorts a prerelease before its release', () => {
    expect(compareSemver('2.0.0-rc.1', '2.0.0')).toBeLessThan(0);
    expect(compareSemver('2.0.0-beta.1', '2.0.0-rc.1')).toBeLessThan(0);
  });
});

describe('release ordering', () => {
  it('sorts newest first by date then version', () => {
    const rows = [
      release({ slug: 'a', version: '1.0.0', releaseDate: '2026-01-01' }),
      release({ slug: 'b', version: '1.2.0', releaseDate: '2026-05-01' }),
      release({ slug: 'c', version: '1.1.0', releaseDate: '2026-05-01' }),
    ];
    expect(sortNewestFirst(rows).map((row) => row.slug)).toEqual(['b', 'c', 'a']);
  });
});

describe('label query parsing', () => {
  it('reads a comma list', () => {
    expect(parseLabelQuery('breaking,fix')).toEqual(['breaking', 'fix']);
  });

  it('reads repeated parameters', () => {
    expect(parseLabelQuery(['breaking', 'feature'])).toEqual(['breaking', 'feature']);
  });

  it('ignores unknown and duplicate labels and keeps a stable order', () => {
    expect(parseLabelQuery(['fix', 'chore', 'fix', 'breaking'])).toEqual(['breaking', 'fix']);
  });

  it('returns nothing for an empty value', () => {
    expect(parseLabelQuery(null)).toEqual([]);
    expect(parseLabelQuery('')).toEqual([]);
  });
});

describe('label filtering', () => {
  const rows = [
    release({ slug: 'one', labels: ['breaking', 'feature'] }),
    release({ slug: 'two', labels: ['feature'] }),
    release({ slug: 'three', labels: ['fix'] }),
  ];

  it('returns everything when no label is active', () => {
    expect(filterByLabels(rows, [])).toHaveLength(3);
  });

  it('AND-combines the active labels', () => {
    expect(filterByLabels(rows, ['breaking']).map((row) => row.slug)).toEqual(['one']);
    expect(filterByLabels(rows, ['feature']).map((row) => row.slug)).toEqual(['one', 'two']);
    expect(filterByLabels(rows, ['feature', 'fix'])).toHaveLength(0);
  });

  it('toggles labels in canonical order', () => {
    expect(toggleLabel([], 'fix')).toEqual(['fix']);
    expect(toggleLabel(['fix'], 'breaking')).toEqual(['breaking', 'fix']);
    expect(toggleLabel(['breaking', 'fix'], 'fix')).toEqual(['breaking']);
  });

  it('counts labels across the corpus', () => {
    expect(countLabels(rows)).toEqual({ breaking: 1, feature: 2, fix: 1 });
  });
});

describe('package summaries', () => {
  const rows = [
    release({ slug: 'core-1', package: 'changeloom-core', version: '1.0.0', releaseDate: '2026-02-01' }),
    release({
      slug: 'core-2',
      package: 'changeloom-core',
      version: '2.0.0',
      releaseDate: '2026-08-01',
      labels: ['breaking'],
    }),
    release({ slug: 'cli-1', package: 'changeloom-cli', version: '0.9.0', releaseDate: '2026-03-01' }),
  ];

  it('groups by package with latest and oldest versions', () => {
    const packages = summarisePackages(rows);
    expect(packages.map((pkg) => pkg.name)).toEqual(['changeloom-cli', 'changeloom-core']);
    const core = packages.find((pkg) => pkg.name === 'changeloom-core');
    expect(core?.releaseCount).toBe(2);
    expect(core?.latestVersion).toBe('2.0.0');
    expect(core?.oldestVersion).toBe('1.0.0');
    expect(core?.labelCounts.breaking).toBe(1);
  });
});
