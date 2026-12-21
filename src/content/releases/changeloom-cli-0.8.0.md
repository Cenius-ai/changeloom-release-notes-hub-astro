---
package: changeloom-cli
version: 0.8.0
releaseDate: 2026-03-03
title: changeloom init scaffolds a release directory
summary: One command to create the release folder, a starter config and the first empty changeset.
labels:
  - feature
changes:
  - type: feature
    description: Added changeloom init, which writes a release directory, a starter config and a template changeset file.
  - type: feature
    description: init detects an existing corpus and refuses to overwrite it unless --force is passed.
---

## Getting started

```bash
npx changeloom init
```

The command creates:

```
src/content/releases/
changeloom.config.mjs
.changeset/template.md
```

If a release directory already exists, `init` stops and prints the path it found.
Pass `--force` to write the scaffolding over it.

## What's next

`changeloom release` turns the newest changeset into a release file. There is a
short walkthrough in the CLI reference.
