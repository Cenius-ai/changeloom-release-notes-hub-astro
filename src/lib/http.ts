import { readSession, type SessionPayload } from './session';
import type { FieldErrors } from './schema';

/**
 * Small HTTP helpers shared by the /api endpoints: JSON responses, body parsing,
 * the session gate that runs before any write, a same-origin check for mutating
 * requests, and an in-process login throttle.
 */

export function jsonResponse(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

export function jsonError(status: number, message: string, extra: Record<string, unknown> = {}): Response {
  return jsonResponse({ ok: false, error: message, ...extra }, status);
}

export function validationErrorResponse(errors: FieldErrors): Response {
  return jsonResponse(
    { ok: false, error: 'The release failed validation.', fieldErrors: errors },
    422,
  );
}

/** Session gate for every mutating endpoint — runs before any filesystem write. */
export function requireMaintainer(request: Request): SessionPayload | null {
  return readSession(request);
}

export function unauthorizedResponse(): Response {
  return jsonError(401, 'Sign in as the maintainer to change releases.');
}

/**
 * CSRF defence for state-changing requests. The session cookie is SameSite=Lax, and
 * any request that carries an Origin header must come from this exact origin.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function readRequestBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    try {
      const parsed = await request.json();
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return {};
    } catch {
      return {};
    }
  }

  if (
    contentType.includes('application/x-www-form-urlencoded') ||
    contentType.includes('multipart/form-data')
  ) {
    const form = await request.formData();
    const entries: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (typeof value !== 'string') continue;
      const existing = entries[key];
      if (existing === undefined) entries[key] = value;
      else if (Array.isArray(existing)) existing.push(value);
      else entries[key] = [existing, value];
    }
    return entries;
  }

  return {};
}

export function prefersJson(request: Request): boolean {
  const accept = request.headers.get('accept') ?? '';
  return accept.includes('application/json');
}

/** Client IP for the login throttle; the sandbox has no proxy chain. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'local';
}

const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_MAX_FAILURES = 10;
const loginAttempts = new Map<string, { failures: number; resetAt: number }>();

export interface ThrottleResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkLoginThrottle(key: string, nowMs: number = Date.now()): ThrottleResult {
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= nowMs) return { allowed: true, retryAfterSeconds: 0 };
  if (entry.failures < LOGIN_MAX_FAILURES) return { allowed: true, retryAfterSeconds: 0 };
  return { allowed: false, retryAfterSeconds: Math.ceil((entry.resetAt - nowMs) / 1000) };
}

export function recordLoginFailure(key: string, nowMs: number = Date.now()): void {
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= nowMs) {
    loginAttempts.set(key, { failures: 1, resetAt: nowMs + LOGIN_WINDOW_MS });
    return;
  }
  entry.failures += 1;
}

export function clearLoginFailures(key: string): void {
  loginAttempts.delete(key);
}
