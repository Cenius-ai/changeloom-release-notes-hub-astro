import { hashPassword } from './password';

/**
 * Single source of truth for every environment-derived setting in the app.
 *
 * Every secret is read with a clearly-marked development fallback so a fresh
 * clone boots with no `.env` present. `install.sh` writes a generated
 * SESSION_SECRET into `.env` when one is missing, so a real install never signs
 * sessions with the development value.
 */

const DEV_SESSION_SECRET = 'cenius-dev-8f1a4c7d2b9e6350';

function readEnv(name: string): string | undefined {
  const fromProcess =
    typeof process !== 'undefined' && process.env ? process.env[name] : undefined;
  const fromVite =
    typeof import.meta !== 'undefined'
      ? (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.[name]
      : undefined;
  const value = (fromProcess ?? fromVite ?? '').trim();
  return value.length > 0 ? value : undefined;
}

/** HMAC key for the maintainer session cookie. */
export const sessionSecret: string = readEnv('SESSION_SECRET') ?? DEV_SESSION_SECRET;

export const usingDevelopmentSecret = sessionSecret === DEV_SESSION_SECRET;

export const maintainer = {
  username: readEnv('MAINTAINER_USERNAME') ?? 'cenius',
  email: readEnv('MAINTAINER_EMAIL') ?? 'cenius@cenius.ai',
  displayName: readEnv('MAINTAINER_NAME') ?? 'Cenius Maintainer',
};

/**
 * The maintainer password is only ever kept as a scrypt hash. When
 * MAINTAINER_PASSWORD_HASH is absent the hash is derived from MAINTAINER_PASSWORD
 * (default `cenius`) through the very same `hashPassword()` used for any write, so
 * the seeded demo credential is verified through the app's real auth path.
 */
export const maintainerPasswordHash: string =
  readEnv('MAINTAINER_PASSWORD_HASH') ?? hashPassword(readEnv('MAINTAINER_PASSWORD') ?? 'cenius');

export const demoCredential = {
  email: maintainer.email,
  username: maintainer.username,
  password: readEnv('MAINTAINER_PASSWORD') ?? 'cenius',
};

/**
 * The demo credential is printed on the sign-in card only while the maintainer
 * account still uses the shipped default password (or a hash was pinned, in which
 * case nothing is revealed). A deployment that sets its own password never leaks it.
 */
export const demoCredentialVisible =
  !readEnv('MAINTAINER_PASSWORD_HASH') && demoCredential.password === 'cenius';

/** Absolute-ish project root, resolved by walking up to the nearest package.json. */
export const site = {
  name: 'Changeloom',
  tagline: 'Release Notes Hub',
  description:
    'A changelog browser and release manager for maintainers who publish with changesets and release-please.',
};
