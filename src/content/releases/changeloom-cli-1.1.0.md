---
package: changeloom-cli
version: 1.1.0
releaseDate: 2026-09-30
title: JSON output and quieter logs
summary: Every command can now emit machine-readable output, and progress lines stop redrawing in CI.
labels:
  - feature
  - fix
changes:
  - type: feature
    description: Every command accepts --json and returns a single machine-readable document on stdout.
  - type: fix
    description: Progress lines respect CI=true and no longer redraw the terminal hundreds of times per run.
---

## `--json` everywhere

Automation no longer has to parse human output:

```bash
changeloom check --json | jq '.failed'
```

```json
{
  "checked": 42,
  "parsed": 40,
  "skipped": 2,
  "failed": [".changeset/broken-file.md"]
}
```

Exit codes are unchanged: `0` for a clean run, `1` when a file fails validation.

## Quieter logs when CI is set

When `CI=true` is present, progress lines are written once per file instead of being
rewritten in place, which keeps build logs readable and stops thousands of carriage
returns from filling the terminal buffer.
