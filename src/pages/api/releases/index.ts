import type { APIRoute } from 'astro';
import {
  isSameOrigin,
  jsonError,
  jsonResponse,
  readRequestBody,
  requireMaintainer,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../../lib/http';
import {
  createRelease,
  listReleases,
  ReleaseConflictError,
  ReleaseValidationError,
} from '../../../lib/releaseFiles';
import { releaseInputFromPayload } from '../../../lib/releaseInput';
import { filterByLabels, parseLabelQuery, sortNewestFirst } from '../../../lib/query';
import { releaseJson } from '../../../lib/presenters';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  const labels = parseLabelQuery(url.searchParams.getAll('labels'));
  const packageFilter = url.searchParams.get('package')?.trim() ?? '';

  try {
    const all = sortNewestFirst(listReleases());
    const scoped = packageFilter
      ? all.filter((release) => release.package === packageFilter)
      : all;
    const filtered = filterByLabels(scoped, labels);

    return jsonResponse({
      ok: true,
      filters: { labels, package: packageFilter || null },
      total: filtered.length,
      corpusTotal: all.length,
      releases: filtered.map(releaseJson),
    });
  } catch (error) {
    console.error('GET /api/releases failed to read the corpus', error);
    return jsonError(500, 'The release corpus could not be read.');
  }
};

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request)) return jsonError(403, 'Cross-origin write rejected.');
  if (!requireMaintainer(request)) return unauthorizedResponse();

  const payload = await readRequestBody(request);
  const input = releaseInputFromPayload(payload);

  try {
    const created = createRelease({ frontmatter: input.frontmatter, body: input.body });
    return jsonResponse({ ok: true, release: releaseJson(created) }, 201);
  } catch (error) {
    if (error instanceof ReleaseValidationError) {
      return validationErrorResponse(error.fieldErrors);
    }
    if (error instanceof ReleaseConflictError) {
      return jsonError(409, 'A release with that package and version already exists.');
    }
    throw error;
  }
};
