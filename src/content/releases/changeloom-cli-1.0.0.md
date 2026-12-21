---
package: changeloom-cli
version: 1.0.0
releaseDate: 2026-07-21
title: CLI 1.0 — one command per release workflow
summary: The release flow is stable. Two long-deprecated flags are removed and a CI check lands.
labels:
  - breaking
  - feature
changes:
  - type: breaking
    description: changeloom release --draft was removed; use changeloom release --dry-run and review the printed diff.
  - type: breaking
    description: The CLI now exits 1 instead of 0 when the release directory is empty, so an empty corpus fails CI.
  - type: feature
    description: Added changeloom check, which fails CI when a release is missing a label.
---

## Breaking changes first

### `--draft` is gone

`--draft` wrote a release file with a `draft: true` key that the parser then ignored.
Use `--dry-run`, which prints the file it would write and exits:

```bash
changeloom release --dry-run
```

### An empty release directory is now an error

Publishing zero releases is almost always a misconfigured path. `changeloom release`
and `changeloom check` both exit 1 and print the directory they looked in.

## New: `changeloom check`

```bash
changeloom check ./src/content/releases
```

The command fails when a release has no label, a non-semver version, or an
`releaseDate` that is not a real calendar date.

## Upgrading from 0.x

Nothing else changed. Both removed behaviours print the replacement command in the
error message.
