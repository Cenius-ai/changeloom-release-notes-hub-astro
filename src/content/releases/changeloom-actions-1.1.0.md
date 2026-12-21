---
package: changeloom-actions
version: 1.1.0
releaseDate: 2026-05-06
title: Retry release uploads once on a network error
summary: A single dropped connection no longer fails the whole publish job.
labels:
  - fix
changes:
  - type: fix
    description: The publish step retries once with the same idempotency key when the API call fails with a network error.
  - type: fix
    description: A failed retry now surfaces the original error message instead of a generic timeout.
---

## Why

GitHub's API occasionally drops a connection mid-upload. The action treated that as a
hard failure, which meant a re-run and a hand-written release note.

## What changed

```yaml
- uses: changeloom/actions/publish@v1.1.0
  with:
    package: changeloom-core
    retries: 1   # default
```

The retry reuses the idempotency key from the first attempt, so a request that *did*
land server-side is not published twice.

## Error reporting

If both attempts fail, the action prints the first error (the cause) and the second
(the retry), rather than a bare "operation timed out".
