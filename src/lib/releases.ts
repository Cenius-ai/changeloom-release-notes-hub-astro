import { getCollection } from 'astro:content';
import { existsSync } from 'node:fs';
import { releasesDir } from './paths';
import { listReleases } from './releaseFiles';
import { sortNewestFirst } from './query';
import type { ReleaseRecord } from './schema';

/**
 * The release corpus as the public pages see it.
 *
 * The dashboard writes Markdown files straight to disk and Astro's content store
 * catches up on its next sync, so a store-only read would be a fraction of a second
 * stale after every publish or delete — long enough for the page a maintainer lands on
 * to disagree with the dashboard. Membership, ordering and frontmatter therefore come
 * from the release directory (validated by the same Zod schema the collection uses),
 * and the content collection still supplies the rendered Markdown body on the detail
 * page via `render(entry)`.
 *
 * A production build ships the collection inside the server bundle without the `src/`
 * tree, so when the directory is absent the collection is the source instead.
 *
 * Only modules that render pages may import this file: it depends on `astro:content`.
 */

function fromCollection(
  entries: Awaited<ReturnType<typeof getCollection<'releases'>>>,
): ReleaseRecord[] {
  return entries.map((entry) => ({
    slug: entry.id,
    package: entry.data.package,
    version: entry.data.version,
    releaseDate: entry.data.releaseDate,
    title: entry.data.title,
    summary: entry.data.summary,
    labels: entry.data.labels,
    changes: entry.data.changes,
    body: entry.body ?? '',
  }));
}

export async function loadReleases(): Promise<ReleaseRecord[]> {
  if (existsSync(releasesDir())) {
    try {
      return sortNewestFirst(listReleases());
    } catch (error) {
      console.error(
        'The release directory could not be read; falling back to the content collection',
        error,
      );
    }
  }

  const entries = await getCollection('releases');
  return sortNewestFirst(fromCollection(entries));
}
