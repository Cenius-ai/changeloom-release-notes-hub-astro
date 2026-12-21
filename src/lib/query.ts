import { LABELS, type Label } from './schema';

/**
 * Pure query helpers shared by the server-rendered pages and the JSON API.
 * Nothing here touches the filesystem or Astro's content API, so both read paths
 * order, filter and group the corpus identically.
 */

export interface ReleaseLike {
  slug: string;
  package: string;
  version: string;
  releaseDate: string;
  title: string;
  summary?: string;
  labels: Label[];
  changes: Array<{ type: Label; description: string }>;
}

function parseVersionParts(version: string): { core: number[]; pre: string | null } {
  const [corePart, prePart] = version.split('+')[0].split('-');
  const core = corePart.split('.').map((value) => Number.parseInt(value, 10) || 0);
  while (core.length < 3) core.push(0);
  return { core, pre: prePart ?? null };
}

/** Semver ordering: numeric core, then prerelease (a prerelease sorts before release). */
export function compareSemver(a: string, b: string): number {
  const left = parseVersionParts(a);
  const right = parseVersionParts(b);

  for (let index = 0; index < 3; index += 1) {
    if (left.core[index] !== right.core[index]) return left.core[index] - right.core[index];
  }

  if (left.pre === right.pre) return 0;
  if (left.pre === null) return 1;
  if (right.pre === null) return -1;
  return left.pre.localeCompare(right.pre, 'en', { numeric: true });
}

/** Newest first: release date descending, then version descending, then slug. */
export function sortNewestFirst<T extends ReleaseLike>(rows: T[]): T[] {
  return [...rows].sort((left, right) => {
    if (left.releaseDate !== right.releaseDate) {
      return left.releaseDate < right.releaseDate ? 1 : -1;
    }
    const byVersion = compareSemver(right.version, left.version);
    if (byVersion !== 0) return byVersion;
    return left.slug.localeCompare(right.slug);
  });
}

const KNOWN_LABELS = new Set<string>(LABELS);

/** Reads `?labels=breaking,feature` (and repeated `?labels=` params) into a label set. */
export function parseLabelQuery(value: string | string[] | null | undefined): Label[] {
  if (!value) return [];
  const parts = (Array.isArray(value) ? value : [value])
    .flatMap((chunk) => chunk.split(','))
    .map((chunk) => chunk.trim().toLowerCase())
    .filter((chunk) => chunk.length > 0);

  const active: Label[] = [];
  for (const label of LABELS) {
    if (parts.includes(label)) active.push(label);
  }
  return active;
}

/** AND-combination: a release must carry every active label. */
export function filterByLabels<T extends { labels: Label[] }>(rows: T[], active: Label[]): T[] {
  if (active.length === 0) return rows;
  return rows.filter((row) => active.every((label) => row.labels.includes(label)));
}

export function toggleLabel(active: Label[], label: Label): Label[] {
  const next = active.includes(label)
    ? active.filter((item) => item !== label)
    : [...active, label];
  return LABELS.filter((item) => next.includes(item));
}

/** `?labels=breaking,feature` fragment (empty string when nothing is active). */
export function labelsQuery(active: Label[]): string {
  return active.length > 0 ? `labels=${active.join(',')}` : '';
}

export function countLabels(rows: Array<{ labels: Label[] }>): Record<Label, number> {
  const counts: Record<Label, number> = { breaking: 0, feature: 0, fix: 0 };
  for (const row of rows) {
    for (const label of row.labels) {
      if (KNOWN_LABELS.has(label)) counts[label] += 1;
    }
  }
  return counts;
}

export interface PackageSummary {
  name: string;
  releaseCount: number;
  latestVersion: string;
  latestDate: string;
  oldestVersion: string;
  labelCounts: Record<Label, number>;
}

/** Groups the corpus into packages ordered by name, with latest/oldest versions. */
export function summarisePackages(rows: ReleaseLike[]): PackageSummary[] {
  const byName = new Map<string, ReleaseLike[]>();
  for (const row of rows) {
    const bucket = byName.get(row.package) ?? [];
    bucket.push(row);
    byName.set(row.package, bucket);
  }

  return [...byName.entries()]
    .map(([name, releases]) => {
      const ordered = sortNewestFirst(releases);
      const ascending = [...releases].sort((a, b) => compareSemver(a.version, b.version));
      return {
        name,
        releaseCount: releases.length,
        latestVersion: ordered[0].version,
        latestDate: ordered[0].releaseDate,
        oldestVersion: ascending[0].version,
        labelCounts: countLabels(releases),
      } satisfies PackageSummary;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function findPackage(rows: ReleaseLike[], name: string): PackageSummary | null {
  return summarisePackages(rows).find((entry) => entry.name === name) ?? null;
}

export function packageVersionsDescending(rows: ReleaseLike[], name: string): string[] {
  return sortNewestFirst(rows.filter((row) => row.package === name)).map((row) => row.version);
}
