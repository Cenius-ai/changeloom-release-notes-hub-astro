# Changeloom Release Notes Hub — complete Astro documentation site example app

A Astro documentation site, open-source and ready to self-host: that's **Changeloom Release Notes Hub**. Changeloom is a clean, minimal Astro site that turns a release-notes content collection into a browsable changelog hub. Changeloom Release Notes Hub ships complete — source, design assets, seed data — under the Apache-2.0 license; no cloud account needed. [Remix Changeloom Release Notes Hub on cenius.ai](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro) for a custom build.


[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE) ![Stack](https://img.shields.io/badge/Stack-Astro-3b82f6) [![Built with cenius.ai](https://img.shields.io/badge/Built%20with-cenius.ai-8b5cf6)](https://cenius.ai)

[![Open in cenius.ai](https://img.shields.io/badge/▶%20Open%20%26%20edit%20in-cenius.ai-8b5cf6?style=for-the-badge)](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro)

> **▶ [Open & edit in cenius.ai](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro)** — one click to an editable workspace: describe changes in plain English, get an instant preview, one-click deploy and host. Modifications made on the platform come with full rebrand & relicense rights.

_Local clone? See [Quick start](#quick-start) below. cenius.ai is the zero-setup path._

## Demo

![Changeloom Release Notes Hub — documentation site](.github/media/poster.png)

![Changeloom Release Notes Hub demo — documentation site built with Astro](.github/media/hero_flagship.gif)

▶ **[Full demo walkthrough](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro)** — watch it on the project page · [download MP4](.github/media/demo.mp4)

## Screenshots

<img src=".github/media/shot-1.png" width="32%" alt="Changeloom Release Notes Hub documentation site screenshot 1"/> <img src=".github/media/shot-2.png" width="32%" alt="Changeloom Release Notes Hub documentation site screenshot 2"/> <img src=".github/media/shot-3.png" width="32%" alt="Changeloom Release Notes Hub documentation site screenshot 3"/>

## Architecture

Astro project, delivered as a complete runnable codebase (75 files). Top-level layout: `config/`, `public/`, `scripts/`, `src/`, `tests/`. `install.sh` wires up dependencies and loads seed records; after it runs the app has real data to show. Step-by-step setup guide: [`INSTALL.md`](INSTALL.md).

## Features

- Release entries from a content collection
- Filter releases by breaking change, feature and fix labels
- Per-package version timeline
- Maintainer email/password sign-in
- Dashboard CRUD writing into the content collection
- Upgrade guide between two chosen versions
- Open-source README and demo credentials

## Quick start

```bash
./install.sh   # installs dependencies + seeds demo data
```

See [`INSTALL.md`](INSTALL.md) for full setup and usage instructions.

## Usage guide

### Overview

Changeloom Release Notes Hub - a changelog browser and release manager built on Astro content collections.

### Quickstart

After completing the install steps in `INSTALL.md`:

```bash
npm run dev    # start the server
## in another terminal:
curl http://localhost:8000/
```

### Endpoints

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

#### curl examples

##### `GET /`

```bash
curl http://localhost:8000/
```

##### `GET /dashboard`

```bash
curl http://localhost:8000/dashboard
```

##### `GET /dashboard/releases/:slug/edit`

```bash
curl http://localhost:8000/dashboard/releases/<slug>/edit
```

##### `GET /dashboard/releases/new`

```bash
curl http://localhost:8000/dashboard/releases/new
```

##### `GET /packages/:package`

```bash
curl http://localhost:8000/packages/<package>
```

### Worked example

1. Boot the server (`npm run dev`).
2. Hit a smoke-test endpoint:

```bash
curl -sS http://localhost:8000/
```

_Full guide: [`USAGE.md`](USAGE.md)_

## FAQ

### What does it take to self-host Changeloom Release Notes Hub?

Everything you need ships in this repo: clone it, run `./install.sh` to install dependencies and seed demo data, then follow [`INSTALL.md`](INSTALL.md) to start it. No external services required.

### How is Changeloom Release Notes Hub built technically?

Powered by Astro. This repo is the real thing — full source, seed data, and all — ready to clone and start up. Highlights include maintainer email/password sign-in.

### Is it OK to ship Changeloom Release Notes Hub as part of a product?

It is. Apache-2.0 licensing means you can build a product on it, sell it, or use it inside a company with no fees. Details: [LICENSE](LICENSE).

### How do I customise Changeloom Release Notes Hub's branding?

Absolutely. [Open it on cenius.ai](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro) and remix it there — platform modifications come with full rebrand and relicense rights over your derivative, so the result is entirely yours.

### How can I customize Changeloom Release Notes Hub without editing code?

Yes — [load it on cenius.ai](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro), describe the change in plain English, and you get back a fresh build with your modification applied.

## License & rebranding

Released under the [Apache License 2.0](LICENSE) (© 2026 Cenius AI) — free for personal and commercial use. The Cenius name/logo are trademarks (see NOTICE).

**Need a customized version?** [Remix this app on cenius.ai](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro) — modifications made on the platform come with **full rebrand & relicense rights** over your derivative.

## Built with cenius.ai

This entire application — code, design, seeded demo data — was generated on **[cenius.ai](https://cenius.ai)** from a plain-English description.

- 🚀 [Build your own app on cenius.ai](https://cenius.ai)
- 🎛️ [Remix Changeloom Release Notes Hub on the marketplace](https://cenius.ai/marketplace/p/changeloom-release-notes-hub?ref=gh&utm_campaign=changeloom-release-notes-hub-astro) — open it in a workspace, prompt for changes, and ship your own version.

More open-source apps: [the Cenius-ai catalog](https://github.com/Cenius-ai) · [showcase index](https://github.com/Cenius-ai/showcase)
