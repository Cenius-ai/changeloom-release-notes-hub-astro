import { describe, expect, it } from 'vitest';
import {
  SESSION_COOKIE,
  clearedSessionCookie,
  createSessionToken,
  parseCookieHeader,
  readSession,
  sessionCookie,
  verifySession,
} from '../src/lib/session';
import { hashPassword, verifyPassword } from '../src/lib/password';

const SECRET = '***REDACTED-SECRET***';

function requestWithCookie(token: string, url = 'http://localhost:4321/dashboard'): Request {
  return new Request(url, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
}

describe('session tokens', () => {
  it('round-trips a signed payload', () => {
    const token = createSessionToken('cenius', 3600, Date.now(), SECRET);
    const payload = verifySession(token, Date.now(), SECRET);
    expect(payload?.sub).toBe('cenius');
    expect(payload?.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it('rejects a tampered signature', () => {
    const token = createSessionToken('cenius', 3600, Date.now(), SECRET);
    const [encoded, signature] = token.split('.');
    const flipped = signature.slice(0, -2) + (signature.endsWith('aa') ? 'bb' : 'aa');
    expect(verifySession(`${encoded}.${flipped}`, Date.now(), SECRET)).toBeNull();
  });

  it('rejects a tampered payload signed with the same key', () => {
    const token = createSessionToken('cenius', 3600, Date.now(), SECRET);
    const [, signature] = token.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: 'attacker', exp: Math.floor(Date.now() / 1000) + 9999 }),
    ).toString('base64url');
    expect(verifySession(`${forgedPayload}.${signature}`, Date.now(), SECRET)).toBeNull();
  });

  it('rejects a token signed with a different secret', () => {
    const token = createSessionToken('cenius', 3600, Date.now(), 'another-secret');
    expect(verifySession(token, Date.now(), SECRET)).toBeNull();
  });

  it('rejects an expired token', () => {
    const token = createSessionToken('cenius', 60, Date.now() - 120_000, SECRET);
    expect(verifySession(token, Date.now(), SECRET)).toBeNull();
  });

  it('rejects malformed tokens', () => {
    expect(verifySession('', Date.now(), SECRET)).toBeNull();
    expect(verifySession('nodot', Date.now(), SECRET)).toBeNull();
    expect(verifySession('.', Date.now(), SECRET)).toBeNull();
    expect(verifySession(undefined, Date.now(), SECRET)).toBeNull();
  });

  it('reads the session from a request cookie header', () => {
    const token = createSessionToken('cenius', 3600, Date.now(), SECRET);
    // The default secret is what readSession uses, so build a token with it.
    const realToken = createSessionToken('cenius');
    const session = readSession(requestWithCookie(realToken));
    expect(session?.sub).toBe('cenius');
    expect(readSession(requestWithCookie(token))).toBeNull();
    expect(readSession(new Request('http://localhost:4321/dashboard'))).toBeNull();
  });
});

describe('session cookies', () => {
  it('is HttpOnly and SameSite=Lax, and only Secure over TLS', () => {
    const plain = sessionCookie(new Request('http://localhost:4321/signin'), 'abc.def');
    expect(plain).toContain('HttpOnly');
    expect(plain).toContain('SameSite=Lax');
    expect(plain).toContain('Path=/');
    expect(plain).not.toContain('Secure');

    const secure = sessionCookie(new Request('https://changeloom.dev/signin'), 'abc.def');
    expect(secure).toContain('Secure');
  });

  it('clears the cookie by expiring it', () => {
    const cleared = clearedSessionCookie(new Request('http://localhost:4321/signin'));
    expect(cleared).toContain('Max-Age=0');
    expect(cleared).toContain('HttpOnly');
  });

  it('parses a cookie header with several cookies', () => {
    const jar = parseCookieHeader('a=1; b=two; empty=');
    expect(jar.a).toBe('1');
    expect(jar.b).toBe('two');
    expect(jar.empty).toBe('');
  });
});

describe('password hashing', () => {
  it('never stores the plaintext and verifies a correct password', () => {
    const hash = hashPassword('cenius');
    expect(hash).not.toContain('cenius');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword('cenius', hash)).toBe(true);
    expect(verifyPassword('wrong', hash)).toBe(false);
  });

  it('salts every hash', () => {
    expect(hashPassword('same-password')).not.toBe(hashPassword('same-password'));
  });

  it('rejects an unknown hash format', () => {
    expect(verifyPassword('cenius', 'plaintext')).toBe(false);
    expect(verifyPassword('cenius', 'md5$abc$def')).toBe(false);
  });
});
