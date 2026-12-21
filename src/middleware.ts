import { defineMiddleware } from 'astro:middleware';
import { usingDevelopmentSecret } from './lib/config';
import { readSession } from './lib/session';

/**
 * Per-response security headers plus the dashboard session gate.
 *
 * - `/dashboard*` is refused before any release data is read or rendered: an
 *   unauthenticated, tampered or expired session is redirected to /signin with the
 *   originally requested path preserved in `next`.
 * - Every response carries the baseline hardening headers. The CSP allows the
 *   framework's own bundled module scripts and scoped styles.
 */

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self' ws: wss:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

function harden(response: Response): Response {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return response;
}

let warnedAboutDevelopmentSecret = false;

export const onRequest = defineMiddleware(async (context, next) => {
  if (usingDevelopmentSecret && !warnedAboutDevelopmentSecret) {
    warnedAboutDevelopmentSecret = true;
    console.warn(
      '[changeloom] SESSION_SECRET is not set: maintainer sessions are signed with the development secret. Set SESSION_SECRET before deploying (install.sh writes one to .env).',
    );
  }

  const url = new URL(context.request.url);
  const isDashboard = url.pathname === '/dashboard' || url.pathname.startsWith('/dashboard/');

  if (isDashboard && !readSession(context.request)) {
    const next_ = `${url.pathname}${url.search}`;
    return harden(
      context.redirect(`/signin?next=${encodeURIComponent(next_)}`, 302),
    );
  }

  const response = await next();
  return harden(response);
});
