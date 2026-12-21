import { createHmac } from 'node:crypto';
import { maintainer, maintainerPasswordHash, sessionSecret } from './config';
import { safeEquals, verifyPassword } from './password';

/**
 * Minimal, self-contained signed-cookie sessions.
 *
 * Cookie value: `<base64url(payload)>.<base64url(HMAC-SHA256(payload))>` where the
 * payload is `{"sub":"<maintainer>","exp":<epoch seconds>}`. `verifySession()`
 * recomputes the signature, compares it in constant time and rejects an expired or
 * re-signed payload — every protected render and every mutating API endpoint runs it
 * before doing any work.
 */

export const SESSION_COOKIE = 'changeloom_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8;

export interface SessionPayload {
  sub: string;
  exp: number;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createSessionToken(
  subject: string = maintainer.username,
  ttlSeconds: number = SESSION_TTL_SECONDS,
  nowMs: number = Date.now(),
  secret: string = sessionSecret,
): string {
  const payload: SessionPayload = {
    sub: subject,
    exp: Math.floor(nowMs / 1000) + ttlSeconds,
  };
  const encoded = base64url(JSON.stringify(payload));
  return `${encoded}.${sign(encoded, secret)}`;
}

export function verifySession(
  token: string | undefined | null,
  nowMs: number = Date.now(),
  secret: string = sessionSecret,
): SessionPayload | null {
  if (!token) return null;

  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;

  const encoded = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  if (!encoded || !signature) return null;

  const expected = sign(encoded, secret);
  if (!safeEquals(signature, expected)) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (typeof payload !== 'object' || payload === null) return null;
  const { sub, exp } = payload as Partial<SessionPayload>;
  if (typeof sub !== 'string' || sub.length === 0) return null;
  if (typeof exp !== 'number' || !Number.isFinite(exp)) return null;
  if (exp * 1000 <= nowMs) return null;

  return { sub, exp };
}

export function parseCookieHeader(header: string | null | undefined): Record<string, string> {
  const jar: Record<string, string> = {};
  if (!header) return jar;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    jar[name] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return jar;
}

export function readSession(request: Request): SessionPayload | null {
  const cookies = parseCookieHeader(request.headers.get('cookie'));
  return verifySession(cookies[SESSION_COOKIE]);
}

function requestIsSecure(request: Request): boolean {
  return new URL(request.url).protocol === 'https:';
}

export function sessionCookie(request: Request, token: string): string {
  const attributes = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  // The preview and local development run over plain HTTP, where a Secure cookie
  // is silently dropped. Only set Secure when the request itself arrived over TLS.
  if (requestIsSecure(request)) attributes.push('Secure');
  return attributes.join('; ');
}

export function clearedSessionCookie(request: Request): string {
  const attributes = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (requestIsSecure(request)) attributes.push('Secure');
  return attributes.join('; ');
}

/** Accepts either the maintainer username or the maintainer email address. */
export function isMaintainerIdentifier(identifier: string): boolean {
  const value = identifier.trim().toLowerCase();
  if (!value) return false;
  return value === maintainer.username.toLowerCase() || value === maintainer.email.toLowerCase();
}

export function checkMaintainerCredential(identifier: string, password: string): boolean {
  // Both checks always run so a wrong username and a wrong password cost the same
  // scrypt verification, and one generic message covers either failure.
  const identifierOk = isMaintainerIdentifier(identifier);
  const passwordOk = verifyPassword(password, maintainerPasswordHash);
  return identifierOk && passwordOk;
}

/** Human-readable subject used in the signed-in shell. */
export function sessionDisplayName(session: SessionPayload): string {
  return session.sub === maintainer.username ? maintainer.displayName : session.sub;
}
