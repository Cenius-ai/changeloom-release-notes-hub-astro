import { describe, expect, it } from 'vitest';
import { buildUpgradeGuide, defaultVersionRange } from '../src/lib/upgrade';
import type { ReleaseLike } from '../src/lib/query';

function release(overrides: Partial<ReleaseLike>): ReleaseLike {
  return {
    slug: 'changeloom-core-1.0.0',
    package: 'changeloom-core',
    version: '1.0.0',
    releaseDate: '2026-01-01',
    title: 'Release',
    labels: ['feature'],
    changes: [],
    ...overrides,
  };
}

const corpus: ReleaseLike[] = [
  release({
    slug: 'changeloom-core-1.0.0',
    version: '1.0.0',
    releaseDate: '2026-02-11',
    changes: [{ type: 'breaking', description: 'Not in range — this is the lower bound.' }],
  }),
  release({
    slug: 'changeloom-core-1.1.0',
    version: '1.1.0',
    releaseDate: '2026-04-08',
    labels: ['fix'],
    changes: [{ type: 'fix', description: 'A fix, not a break.' }],
  }),
  release({
    slug: 'changeloom-core-2.0.0',
    version: '2.0.0',
    releaseDate: '2026-08-26',
    labels: ['breaking'],
    changes: [
      { type: 'breaking', description: 'The config file is ESM only.' },
      { type: 'breaking', description: 'summary becomes title.' },
      { type: 'feature', description: 'Added a migration command.' },
    ],
  }),
  release({
    slug: 'changeloom-core-2.1.0',
    version: '2.1.0',
    releaseDate: '2026-10-14',
    labels: ['feature'],
    changes: [{ type: 'feature', description: 'Delta cache.' }],
  }),
  release({
    slug: 'changeloom-cli-1.0.0',
    package: 'changeloom-cli',
    version: '1.0.0',
    releaseDate: '2026-07-21',
    labels: ['breaking'],
    changes: [{ type: 'breaking', description: 'A break in another package.' }],
  }),
];

describe('upgrade guide', () => {
  it('lists breaking changes after `from` up to and including `to`', () => {
    const guide = buildUpgradeGuide(corpus, 'changeloom-core', '1.0.0', '2.0.0');
    expect(guide.changeCount).toBe(2);
    expect(guide.releases.map((item) => item.version)).toEqual(['2.0.0']);
    expect(guide.releases[0].breakingChanges).toContain('summary becomes title.');
  });

  it('excludes the lower bound and includes the upper bound', () => {
    const guide = buildUpgradeGuide(corpus, 'changeloom-core', '1.1.0', '2.0.0');
    expect(guide.releases.map((item) => item.version)).toEqual(['2.0.0']);

    const inclusive = buildUpgradeGuide(corpus, 'changeloom-core', '1.0.0', '1.0.0');
    expect(inclusive.releases).toHaveLength(0);
  });

  it('returns an empty guide when nothing in range breaks', () => {
    const guide = buildUpgradeGuide(corpus, 'changeloom-core', '2.0.0', '2.1.0');
    expect(guide.releases).toHaveLength(0);
    expect(guide.changeCount).toBe(0);
    expect(guide.scannedVersions).toBe(1);
  });

  it('swaps a reversed range and says so', () => {
    const guide = buildUpgradeGuide(corpus, 'changeloom-core', '2.0.0', '1.0.0');
    expect(guide.swapped).toBe(true);
    expect(guide.from).toBe('1.0.0');
    expect(guide.to).toBe('2.0.0');
    expect(guide.changeCount).toBe(2);
  });

  it('orders the releases by ascending version', () => {
    // The page scopes the corpus to one package before building the guide.
    const scoped = corpus.filter((row) => row.package === 'changeloom-core');
    const guide = buildUpgradeGuide(scoped, 'changeloom-core', '0.9.0', '2.1.0');
    expect(guide.releases.map((item) => item.version)).toEqual(['1.0.0', '2.0.0']);
  });

  it('never crosses package boundaries', () => {
    const guide = buildUpgradeGuide(
      corpus.filter((row) => row.package === 'changeloom-core'),
      'changeloom-core',
      '0.9.0',
      '3.0.0',
    );
    expect(guide.releases.every((item) => corpus.some((row) => row.slug === item.slug && row.package === 'changeloom-core'))).toBe(true);
  });

  it('surfaces a breaking release that carries no per-change entry', () => {
    const rows = [
      release({ slug: 'x-1.0.0', version: '1.0.0' }),
      release({
        slug: 'x-2.0.0',
        version: '2.0.0',
        labels: ['breaking'],
        changes: [],
        title: 'Big rewrite',
      }),
    ];
    const guide = buildUpgradeGuide(rows, 'changeloom-core', '1.0.0', '2.0.0');
    expect(guide.releases).toHaveLength(1);
    expect(guide.releases[0].breakingChanges[0]).toMatch(/labelled as a breaking release/);
  });

  it('defaults to oldest → newest versions', () => {
    expect(defaultVersionRange(corpus, 'changeloom-core')).toEqual({ from: '1.0.0', to: '2.1.0' });
  });
});
