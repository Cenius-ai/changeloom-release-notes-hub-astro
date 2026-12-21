---
package: changeloom-core
version: 1.1.0
releaseDate: 2026-04-08
title: Prerelease-aware version ordering
summary: Prereleases sort where you expect them, and an unclosed code fence no longer aborts a parse.
labels:
  - feature
  - fix
changes:
  - type: feature
    description: Version sorting understands prerelease identifiers, so 2.0.0-rc.1 now sorts before 2.0.0.
  - type: fix
    description: A Markdown file that ended inside an unclosed code fence no longer throws during parsing.
---

## Highlights

Release pages generated from `2.0.0-rc.1` used to appear *after* `2.0.0` because the
sort compared raw strings. Ordering now follows semver precedence:

```
1.9.0  <  2.0.0-rc.1  <  2.0.0-rc.2  <  2.0.0
```

## Parser fixes

An unterminated code fence is a common copy-paste accident. Instead of aborting the
whole directory parse, Changeloom now closes the fence at end of file and records a
warning you can surface in CI.

```ts
const { releases, warnings } = await parseChangelogDir('./.changeset');
if (warnings.length > 0) console.warn(warnings);
```

## Acknowledgements

Thanks to @rafaelm for the reproduction, and to everyone who triaged the eleven
duplicate issues it produced.
