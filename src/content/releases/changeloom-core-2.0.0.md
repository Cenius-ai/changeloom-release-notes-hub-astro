---
package: changeloom-core
version: 2.0.0
releaseDate: 2026-08-26
title: Frontmatter rename and an ESM-only config
summary: Two renames that touch every existing corpus, plus a migration command that does the rewrite for you.
labels:
  - breaking
  - feature
changes:
  - type: breaking
    description: changeloom.config.js is replaced by changeloom.config.mjs; the CommonJS entry point is no longer read.
  - type: breaking
    description: The summary frontmatter key is now title; the old key is rejected with a message that points at the migration command.
  - type: feature
    description: Added changeloom migrate, which rewrites a v1 corpus to the 2.0 frontmatter shape in place.
---

## Upgrade in one command

```bash
npx changeloom migrate ./src/content/releases --write
```

The command rewrites `summary:` to `title:` and renames `changeloom.config.js` to
`changeloom.config.mjs`. Run it without `--write` first to see the diff.

## Breaking change 1 — the config file is ESM only

The CommonJS entry point was the last thing keeping the parser on a dual build. It is
gone. If your config only exports an object, the rename is the whole migration:

```js
// changeloom.config.mjs
export default {
  releaseDir: './src/content/releases',
};
```

## Breaking change 2 — `summary` becomes `title`

`title` is required on every release and is what the release list renders.
`summary` is now the optional one-line abstract below it.

| v1 field | v2 field | Required |
| --- | --- | --- |
| `summary` | `title` | yes |
| — | `summary` | no |

## Notes

- Node 20 or newer, per the new `engines` field.
- The parser no longer reads `.changeset/config.json` v1 files.
