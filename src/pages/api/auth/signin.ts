import type { APIRoute } from 'astro';
import {
  checkLoginThrottle,
  clearLoginFailures,
  clientKey,
  isSameOrigin,
  jsonError,
  jsonResponse,
  prefersJson,
  readRequestBody,
  recordLoginFailure,
} from '../../../lib/http';
import {
  checkMaintainerCredential,
  createSessionToken,
  sessionCookie,
} from '../../../lib/session';

export const prerender = false;

/** Only allow same-site relative targets for the post-login redirect. */
function safeNextTarget(value: unknown): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/dashboard';
  return raw;
}

function signinErrorTarget(error: string, identifier: string, next: string): string {
  const params = new URLSearchParams({ error });
  if (identifier) params.set('identifier', identifier);
  if (next !== '/dashboard') params.set('next', next);
  return `/signin?${params.toString()}`;
}

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request)) {
    return jsonError(403, 'This request did not come from Changeloom.');
  }

  const payload = await readRequestBody(request);
  // The form names its field `username`; API clients may send `identifier` or `email`.
  const rawIdentifier = payload.username ?? payload.identifier ?? payload.email ?? '';
  const identifier = typeof rawIdentifier === 'string' ? rawIdentifier.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const next = safeNextTarget(payload.next);
  const wantsJson = prefersJson(request);
  const throttleKey = clientKey(request);

  const throttle = checkLoginThrottle(throttleKey);
  if (!throttle.allowed) {
    if (wantsJson) {
      return jsonResponse(
        { ok: false, error: 'Too many sign-in attempts. Try again shortly.' },
        429,
        { 'Retry-After': String(throttle.retryAfterSeconds) },
      );
    }
    return new Response(null, {
      status: 303,
      headers: { Location: signinErrorTarget('throttled', identifier, next) },
    });
  }

  if (!identifier || !password) {
    if (wantsJson) return jsonError(400, 'Enter your username or email and your password.');
    const reason = !identifier ? 'identifier-missing' : 'password-missing';
    return new Response(null, {
      status: 303,
      headers: { Location: signinErrorTarget(reason, identifier, next) },
    });
  }

  if (!checkMaintainerCredential(identifier, password)) {
    recordLoginFailure(throttleKey);
    if (wantsJson) return jsonError(401, 'Those credentials do not match the maintainer account.');
    return new Response(null, {
      status: 303,
      headers: { Location: signinErrorTarget('invalid', identifier, next) },
    });
  }

  clearLoginFailures(throttleKey);
  const token = createSessionToken();

  if (wantsJson) {
    return jsonResponse(
      { ok: true, redirect: next, subject: 'maintainer' },
      200,
      { 'Set-Cookie': sessionCookie(request, token) },
    );
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: next,
      'Set-Cookie': sessionCookie(request, token),
    },
  });
};
