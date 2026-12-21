import type { APIRoute } from 'astro';
import { isSameOrigin, jsonError } from '../../../lib/http';
import { clearedSessionCookie, readSession } from '../../../lib/session';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request)) {
    return jsonError(403, 'This request did not come from Changeloom.');
  }

  // The session is dropped server-side by expiring the cookie the browser holds;
  // a missing or already-invalid cookie is not an error, it is already signed out.
  void readSession(request);

  return new Response(null, {
    status: 303,
    headers: {
      Location: '/signin?signed-out=1',
      'Set-Cookie': clearedSessionCookie(request),
    },
  });
};
