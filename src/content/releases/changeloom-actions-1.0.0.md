---
package: changeloom-actions
version: 1.0.0
releaseDate: 2026-02-25
title: Publish a release from GitHub Actions
summary: A first-party action that publishes the newest changeset when a pull request merges.
labels:
  - feature
changes:
  - type: feature
    description: Added changeloom/actions/publish, which reads the merged changesets and opens a release commit.
  - type: feature
    description: The action exposes a release-url output for downstream steps.
---

## Usage

```yaml
- uses: changeloom/actions/publish@v1
  with:
    package: changeloom-core
    token: ${{ secrets.GITHUB_TOKEN }}
- run: echo "Published ${{ steps.publish.outputs.release-url }}"
```

## What it does

1. Reads the changeset files touched by the merged pull request.
2. Parses them with `changeloom-core`.
3. Writes the release file and commits it on the release branch.

The action is idempotent: running it twice for the same release leaves the second run
a no-op with a warning.
