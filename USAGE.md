# Using changeloom-release-notes-hub

## Overview

Changeloom Release Notes Hub - a changelog browser and release manager built on Astro content collections.

## Quickstart

After completing the install steps in `INSTALL.md`:

```bash
npm run dev    # start the server
# in another terminal:
curl http://localhost:8000/
```

## Endpoints

Every endpoint below was extracted from the source by the route scanner (Next.js / FastAPI / Flask / Django / Express).

| Method | Path | Source file |
|--------|------|-------------|
| `GET` | `/` | `src/pages/index.astro` |
| `GET` | `/dashboard` | `src/pages/dashboard/index.astro` |
| `GET` | `/dashboard/releases/:slug/edit` | `src/pages/dashboard/releases/[slug]/edit.astro` |
| `GET` | `/dashboard/releases/new` | `src/pages/dashboard/releases/new.astro` |
| `GET` | `/packages/:package` | `src/pages/packages/[package].astro` |
| `GET` | `/releases/:slug` | `src/pages/releases/[slug].astro` |
| `GET` | `/signin` | `src/pages/signin.astro` |
| `GET` | `/upgrade` | `src/pages/upgrade.astro` |

### curl examples

#### `GET /`

```bash
curl http://localhost:8000/
```

#### `GET /dashboard`

```bash
curl http://localhost:8000/dashboard
```

#### `GET /dashboard/releases/:slug/edit`

```bash
curl http://localhost:8000/dashboard/releases/<slug>/edit
```

#### `GET /dashboard/releases/new`

```bash
curl http://localhost:8000/dashboard/releases/new
```

#### `GET /packages/:package`

```bash
curl http://localhost:8000/packages/<package>
```

## Worked example

1. Boot the server (`npm run dev`).
2. Hit a smoke-test endpoint:

```bash
curl -sS http://localhost:8000/
```

3. If you get a JSON / HTML response, the server is healthy. Inspect `.env` if it errors with an auth/config failure.

## Reference

### Entry points

_No explicit entry points declared in this project's manifests._

### Surface index (auto-extracted)

| Kind | Title | Source file |
|------|-------|-------------|
| route | `/` | `src/pages/index.astro` |
| route | `/dashboard` | `src/pages/dashboard/index.astro` |
| route | `/dashboard/releases/:slug/edit` | `src/pages/dashboard/releases/[slug]/edit.astro` |
| route | `/dashboard/releases/new` | `src/pages/dashboard/releases/new.astro` |
| route | `/packages/:package` | `src/pages/packages/[package].astro` |
| route | `/releases/:slug` | `src/pages/releases/[slug].astro` |
| route | `/signin` | `src/pages/signin.astro` |
| route | `/upgrade` | `src/pages/upgrade.astro` |

## Next steps

- Read [INSTALL.md](./INSTALL.md) if anything in the Quickstart didn't work.
- Inspect `.env.example` for the full list of environment variables this project understands.
- See [README.md](./README.md) for the architecture diagram + feature list.
