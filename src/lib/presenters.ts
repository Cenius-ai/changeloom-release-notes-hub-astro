import type { ReleaseRecord } from './schema';

/** JSON shape shared by the public read endpoints. */
export function releaseJson(release: ReleaseRecord) {
  return {
    slug: release.slug,
    package: release.package,
    version: release.version,
    releaseDate: release.releaseDate,
    title: release.title,
    summary: release.summary ?? '',
    labels: release.labels,
    changes: release.changes,
    url: `/releases/${release.slug}`,
  };
}
