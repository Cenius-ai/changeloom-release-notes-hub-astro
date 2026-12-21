---
package: changeloom-core
version: 1.0.0
releaseDate: 2026-02-11
title: First stable release of the Changeloom parser
summary: The changeset reader leaves preview — point it at a directory and get typed releases back.
labels:
  - feature
changes:
  - type: feature
    description: Added parseChangelogDir(), which reads every changeset file in a directory and returns typed release objects.
  - type: feature
    description: Every parsed change now carries a type of breaking, feature or fix.
---

## Why this exists

Changeloom started as a script that turned our `changesets` folder into a Markdown
release page once a week. 1.0.0 is that script with the rough edges filed off: one
call reads the directory, validates every entry and hands you releases you can sort.

```ts
import { parseChangelogDir } from 'changeloom-core';

const releases = await parseChangelogDir('./.changeset');

for (const release of releases) {
  console.log(release.version, release.changes.length, 'changes');
}
```

## What you get

- A typed `Release` object per file, with `version`, `date` and `labels`.
- A `changes` array where the `type` field is one of `breaking`, `feature` or `fix`.
- A stable sort: newest release first, ties broken by semver.

## Upgrading

Nothing to do — 1.0.0 is the first stable cut, and the preview namespace
`changeloom/next` re-exports the same functions.
