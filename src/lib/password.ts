import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Password hashing for the maintainer credential.
 *
 * scrypt with a 16-byte per-password salt and a 64-byte derived key. The stored
 * format is `scrypt$<salt base64url>$<key base64url>`; verification recomputes the
 * key and compares in constant time, so no plaintext password is ever compared or
 * persisted.
 */

const KEY_LENGTH = 64;
const SCHEME = 'scrypt';

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, KEY_LENGTH);
  return `${SCHEME}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [scheme, saltPart, keyPart] = storedHash.split('$');
  if (scheme !== SCHEME || !saltPart || !keyPart) return false;

  const expected = Buffer.from(keyPart, 'base64url');
  if (expected.length === 0) return false;

  const actual = scryptSync(password, Buffer.from(saltPart, 'base64url'), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Constant-time comparison for short tokens (used for the session signature). */
export function safeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
