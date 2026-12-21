---
package: changeloom-core
version: 1.2.1
releaseDate: 2026-06-29
title: Fix duplicated labels on repeated changeset entries
summary: A changeset that listed the same label twice produced duplicate chips on the release page.
labels:
  - fix
changes:
  - type: fix
    description: Labels are deduplicated before rendering, so a repeated "feature" entry produces one chip.
  - type: fix
    description: The parser no longer mutates the input frontmatter object while deduplicating.
---

## What broke

When a changeset file listed the same label twice — usually from a rebase that kept
both lines — the release page rendered two identical chips and the filter count for
that label was off by one.

```diff
 labels:
   - feature
   - feature
```

Labels are now deduplicated while parsing, and the input object is left untouched so
callers can compare what they passed in with what came back.

## Who is affected

Only projects on 1.2.0 that list a label twice. There is no data to migrate.
