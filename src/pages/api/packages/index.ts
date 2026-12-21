import type { APIRoute } from 'astro';
import { jsonError, jsonResponse } from '../../../lib/http';
import { listReleases } from '../../../lib/releaseFiles';
import { summarisePackages } from '../../../lib/query';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const packages = summarisePackages(listReleases());
    return jsonResponse({ ok: true, total: packages.length, packages });
  } catch (error) {
    console.error('GET /api/packages failed to read the corpus', error);
    return jsonError(500, 'The package list could not be read.');
  }
};
