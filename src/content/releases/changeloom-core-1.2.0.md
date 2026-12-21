---
package: changeloom-core
version: 1.2.0
releaseDate: 2026-06-17
title: Pluggable frontmatter conventions
summary: Map your repository's own frontmatter keys onto version, date and labels.
labels:
  - feature
changes:
  - type: feature
    description: Added the frontmatterConventions option so a repository can map its own keys to version, date and labels.
  - type: feature
    description: The parser now reports which convention matched, so a mixed directory can be audited.
---

## Bring your own keys

Not every project writes `version` and `releaseDate`. With
`frontmatterConventions` you can describe how your corpus is spelled instead of
rewriting every file:

```ts
await parseChangelogDir('./releases', {
  frontmatterConventions: {
    version: 'semver',
    releaseDate: 'date',
    labels: 'tags',
  },
});
```

The parser tries each convention in order and records which one matched, so a
directory that mixes two eras of files is still auditable.

## Notes

- Conventions never change the output shape; `Release.version` stays a semver string.
- A file that matches no convention is skipped with a warning rather than throwing.
