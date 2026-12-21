import type { APIRoute } from 'astro';

export const prerender = false;

/**
 * Liveness probe. `/` is the real front door; this is the cheap one a supervisor can
 * poll without touching the content collection.
 */
export const GET: APIRoute = () =>
  new Response('ok', {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
