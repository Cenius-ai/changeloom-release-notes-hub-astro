---
package: changeloom-actions
version: 2.0.0
releaseDate: 2026-07-08
title: Action runtime moves to Node 24
summary: The action now runs on the node24 runtime, and publish no longer guesses the package.
labels:
  - breaking
changes:
  - type: breaking
    description: The action runs on node24; self-hosted runners must be updated to runner 2.327.1 or newer.
  - type: breaking
    description: The publish input is now required; the action no longer infers a package from the repository name.
---

## Breaking change 1 — `node24`

GitHub deprecated the `node20` runtime for actions. `changeloom/actions@v2` declares
`node24`, which means:

- GitHub-hosted runners need no change.
- Self-hosted runners need runner `2.327.1` or newer. Older runners fail with
  `Unexpected value 'node24'`.

## Breaking change 2 — `package` is required

The action used to strip the `changeloom-` prefix from the repository name when the
`package` input was missing. That guessed wrong for monorepos and for repositories
that publish more than one package.

```yaml
- uses: changeloom/actions/publish@v2
  with:
    package: changeloom-core   # now required
```

## Migration checklist

1. Update self-hosted runners.
2. Add the `package` input to every workflow that uses the action.
3. Pin to `@v2`; `@v1` keeps working until January 2027.
