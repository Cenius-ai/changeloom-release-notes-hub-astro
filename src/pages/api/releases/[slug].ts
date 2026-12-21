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
  deleteRelease,
  InvalidSlugError,
  readRelease,
  ReleaseConflictError,
  ReleaseNotFoundError,
  ReleaseValidationError,
  updateRelease,
} from '../../../lib/releaseFiles';
import { payloadHasBody, releaseInputFromPayload } from '../../../lib/releaseInput';
import { releaseJson } from '../../../lib/presenters';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug ?? '';
  try {
    const release = readRelease(slug);
    if (!release) return jsonError(404, `No release exists for "${slug}".`);
    return jsonResponse({ ok: true, release: { ...releaseJson(release), body: release.body } });
  } catch (error) {
    if (error instanceof InvalidSlugError) return jsonError(400, 'That release slug is not valid.');
    if (error instanceof ReleaseValidationError) {
      return jsonError(500, 'That release file does not match the release schema.', {
        fieldErrors: error.fieldErrors,
      });
    }
    console.error(`GET /api/releases/${slug} failed`, error);
    return jsonError(500, 'The release could not be read.');
  }
};

async function handleUpdate(request: Request, slug: string): Promise<Response> {
  if (!isSameOrigin(request)) return jsonError(403, 'Cross-origin write rejected.');
  if (!requireMaintainer(request)) return unauthorizedResponse();

  const payload = await readRequestBody(request);
  const input = releaseInputFromPayload(payload);

  try {
    const updated = updateRelease({
      slug,
      frontmatter: input.frontmatter,
      body: payloadHasBody(payload) ? input.body : undefined,
    });
    return jsonResponse({ ok: true, release: releaseJson(updated) });
  } catch (error) {
    if (error instanceof ReleaseValidationError) return validationErrorResponse(error.fieldErrors);
    if (error instanceof ReleaseNotFoundError) return jsonError(404, `No release exists for "${slug}".`);
    if (error instanceof ReleaseConflictError) {
      return jsonError(409, 'Another release already uses that package and version.');
    }
    if (error instanceof InvalidSlugError) return jsonError(400, 'That release slug is not valid.');
    throw error;
  }
}

function handleDelete(request: Request, slug: string): Response {
  if (!isSameOrigin(request)) return jsonError(403, 'Cross-origin write rejected.');
  if (!requireMaintainer(request)) return unauthorizedResponse();

  try {
    const removed = deleteRelease(slug);
    if (!removed) return jsonError(404, `No release exists for "${slug}".`);
    return jsonResponse({ ok: true, deleted: slug });
  } catch (error) {
    if (error instanceof InvalidSlugError) return jsonError(400, 'That release slug is not valid.');
    throw error;
  }
}

export const PUT: APIRoute = async ({ params, request }) =>
  handleUpdate(request, params.slug ?? '');

export const PATCH: APIRoute = async ({ params, request }) =>
  handleUpdate(request, params.slug ?? '');

export const DELETE: APIRoute = async ({ params, request }) =>
  handleDelete(request, params.slug ?? '');

/**
 * HTML forms cannot send DELETE, so a client may post here with `_method=DELETE`
 * (the dashboard's own confirm form posts to /dashboard instead). Every write method —
 * POST, PUT and DELETE — answers 401 JSON when the session cookie is missing, tampered
 * or expired, and does so before anything touches the filesystem.
 */
export const POST: APIRoute = async ({ params, request }) => {
  const slug = params.slug ?? '';
  if (!isSameOrigin(request)) return jsonError(403, 'Cross-origin write rejected.');
  if (!requireMaintainer(request)) return unauthorizedResponse();

  const payload = await readRequestBody(request);
  const method = typeof payload._method === 'string' ? payload._method.toUpperCase() : '';

  if (method === 'DELETE') return handleDelete(request, slug);

  return handleUpdate(request, slug);
};
