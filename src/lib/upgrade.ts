import { compareSemver, sortNewestFirst, type ReleaseLike } from './query';

/**
 * Upgrade-guide computation: every breaking change published in the versions
 * strictly after `from` and up to and including `to`, in ascending version order.
 */

export interface UpgradeRelease {
  version: string;
  slug: string;
  releaseDate: string;
  title: string;
  breakingChanges: string[];
}

export interface UpgradeGuide {
  packageName: string;
  from: string;
  to: string;
  /** True when the requested from/to arrived the wrong way round and were swapped. */
  swapped: boolean;
  /** Releases inside the range that carry at least one breaking change. */
  releases: UpgradeRelease[];
  changeCount: number;
  scannedVersions: number;
}

export function buildUpgradeGuide(
  rows: ReleaseLike[],
  packageName: string,
  from: string,
  to: string,
): UpgradeGuide {
  const swapped = compareSemver(from, to) > 0;
  const lower = swapped ? to : from;
  const upper = swapped ? from : to;

  const inRange = rows
    .filter((row) => compareSemver(row.version, lower) > 0 && compareSemver(row.version, upper) <= 0)
    .sort((left, right) => compareSemver(left.version, right.version));

  const releases: UpgradeRelease[] = [];
  let changeCount = 0;

  for (const row of inRange) {
    const breakingChanges = row.changes
      .filter((change) => change.type === 'breaking')
      .map((change) => change.description);
    // A release also counts as breaking when it carries the breaking label but no
    // per-change entry names the break.
    if (breakingChanges.length === 0 && row.labels.includes('breaking')) {
      breakingChanges.push(`${row.title} is labelled as a breaking release.`);
    }
    if (breakingChanges.length === 0) continue;
    changeCount += breakingChanges.length;
    releases.push({
      version: row.version,
      slug: row.slug,
      releaseDate: row.releaseDate,
      title: row.title,
      breakingChanges,
    });
  }

  return {
    packageName,
    from: lower,
    to: upper,
    swapped,
    releases,
    changeCount,
    scannedVersions: inRange.length,
  };
}

/** Oldest → newest from/to defaults for a package. */
export function defaultVersionRange(rows: ReleaseLike[], packageName: string): { from: string; to: string } {
  const versions = sortNewestFirst(rows.filter((row) => row.package === packageName)).map(
    (row) => row.version,
  );
  const ascending = [...versions].sort(compareSemver);
  if (ascending.length === 0) return { from: '', to: '' };
  if (ascending.length === 1) return { from: ascending[0], to: ascending[0] };
  return { from: ascending[0], to: ascending[ascending.length - 1] };
}
