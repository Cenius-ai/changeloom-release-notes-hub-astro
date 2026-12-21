---
package: changeloom-cli
version: 0.9.0
releaseDate: 2026-05-12
title: Correct exit code when a changelog file is skipped
summary: Skipped files now report exit code 0, and only a real parse failure fails the build.
labels:
  - fix
changes:
  - type: fix
    description: changeloom check exits 0 when files are skipped for an unknown convention, and 1 only on a parse error.
  - type: fix
    description: The summary line counts skipped files separately from failures.
---

## The bug

`changeloom check` treated *skipped* and *failed* as the same thing. A repository that
kept a `README.md` in its release directory failed CI on every run, even though the
parser had simply ignored the file.

## Behaviour now

| Outcome | Exit code |
| --- | --- |
| All files parsed | 0 |
| Some files skipped (no matching convention) | 0 |
| At least one file failed validation | 1 |

The summary line reports both numbers:

```
checked 42 files: 40 parsed, 2 skipped, 0 failed
```
