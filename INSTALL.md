# Installing and running Changeloom

Changeloom Release Notes Hub is a single Node application: Astro (server output) plus a
file-backed content collection. There is no database and no external service.

## Prerequisites

| Requirement | Version | Notes |
| --- | --- | --- |
| Node.js | 22.23.4 or newer | `node --version` — Astro 7 requires it |
| npm | 9.6.5 or newer | ships with Node 22 |

Nothing else is required: the fonts are bundled from npm packages, and every asset the
pages load is served from this repository.

## 1. One-command setup

```bash
sh install.sh
```

The script:

1. copies `.env.example` to `.env` if `.env` does not exist,
2. writes a freshly generated 32-byte `SESSION_SECRET` into `.env`,
3. runs `npm install --no-audit --no-fund`,
4. runs `npm run seed`, which validates the committed release corpus and prints a summary,

then **exits**. It never starts a server and never installs a system package.

## 2. Seed the release corpus (already done by step 1)

```bash
npm run seed
```

Idempotent. The corpus lives in `src/content/releases/*.md` and is committed to the
repository, so this step verifies that every file parses and matches the release schema.
Running it again is safe; it never starts the HTTP server.

## 3. Run in development

```bash
npm run dev
```

The dev server binds `$DEV_HOST` (default `0.0.0.0`) on `$PORT`, falling back to Astro's
conventional port 4321 when `PORT` is unset — so a host that exports `PORT`/`DEV_HOST`
gets that origin, and a plain local run gets <http://localhost:4321>. Nothing in the
code hardcodes a localhost origin: both values are read from the environment at boot.
`/health` answers `200 ok` for a supervisor.

## 4. Production build (optional)

```bash
npm run build      # emits dist/
node ./dist/server/entry.mjs
```

## Demo maintainer account

| Username | Email | Password | Role |
| --- | --- | --- | --- |
| `cenius` | `cenius@cenius.ai` | `cenius` | Maintainer (full access to the dashboard) |

Either the username or the email signs in. The password is hashed with scrypt through the
application's own auth code path at boot; it is never stored or compared in plaintext.
Demo accounts are for preview and evaluation — remove them before a production deploy by
setting `MAINTAINER_PASSWORD_HASH` (or a different `MAINTAINER_PASSWORD`) and
`SESSION_SECRET`.

## Environment variables

Every variable is optional; the defaults keep a fresh clone bootable. See `.env.example`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SESSION_SECRET` | generated dev value | HMAC key for the session cookie |
| `MAINTAINER_USERNAME` | `cenius` | Demo maintainer username |
| `MAINTAINER_EMAIL` | `cenius@cenius.ai` | Demo maintainer email |
| `MAINTAINER_NAME` | `Cenius Maintainer` | Name shown in the signed-in shell |
| `MAINTAINER_PASSWORD` | `cenius` | Hashed with scrypt at boot |
| `MAINTAINER_PASSWORD_HASH` | — | Pin a scrypt hash instead of the password |
| `PORT` | `4321` | Dev server port |
| `DEV_HOST` | `0.0.0.0` | Interface/host the dev server binds and reports |
| `CHANGELOOM_RELEASES_DIR` | `src/content/releases` | Alternate corpus directory |

## Tests

```bash
npm test
```

Vitest covers the session signing/verification, the release schema, the file write path
(including Markdown body preservation), the filter and upgrade-guide logic, and the 401
contract of the write endpoints.
