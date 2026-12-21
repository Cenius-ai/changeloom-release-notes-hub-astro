---
package: changeloom-actions
version: 2.0.1
releaseDate: 2026-09-09
title: Fix input handling for repository names with dots
summary: Repositories such as docs.changeloom.dev no longer lose the segment after the first dot.
labels:
  - fix
changes:
  - type: fix
    description: The repository name parser keeps dots, so docs.changeloom.dev is treated as one name.
  - type: fix
    description: A missing package input now prints the migration note instead of an empty error.
---

## The bug

The action split the repository name on the first `.` while looking for a package
suffix. In a repository called `docs.changeloom.dev` that produced the package name
`docs`, and the publish step failed with a 404 that named no cause.

## Fixed

- Repository names keep their dots.
- When `package` is missing the action prints the v2 migration note:

```
The 'package' input is required since v2.
See https://github.com/changeloom/actions/releases/tag/v2.0.0
```

No configuration changes are needed if you already pass `package` explicitly.
