import type { APIRoute } from 'astro';
import { jsonError, jsonResponse } from '../../../../lib/http';
import { listReleases } from '../../../../lib/releaseFiles';
import { findPackage, sortNewestFirst } from '../../../../lib/query';
import { releaseJson } from '../../../../lib/presenters';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const name = decodeURIComponent(params.package ?? '');
  try {
    const all = listReleases();
    const summary = findPackage(all, name);
    if (!summary) {
      return jsonError(404, `No package named "${name}" exists in the corpus.`, {
        available: summariseNames(all),
      });
    }
    const releases = sortNewestFirst(all.filter((release) => release.package === name));
    return jsonResponse({
      ok: true,
      package: summary,
      releases: releases.map(releaseJson),
    });
  } catch (error) {
    console.error(`GET /api/packages/${name}/timeline failed`, error);
    return jsonError(500, 'The package timeline could not be read.');
  }
};

function summariseNames(rows: Array<{ package: string }>): string[] {
  return [...new Set(rows.map((row) => row.package))].sort();
}
