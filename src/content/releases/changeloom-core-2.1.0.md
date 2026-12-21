---
package: changeloom-core
version: 2.1.0
releaseDate: 2026-10-14
title: Incremental parsing and a friendlier diff
summary: A delta cache makes re-parsing a large corpus cheap, and the changeset diff now says which file it came from.
labels:
  - feature
  - fix
changes:
  - type: feature
    description: Added a delta cache so re-parsing an unchanged changelog takes under 5 ms instead of 400 ms.
  - type: feature
    description: parseChangelogDir() accepts a cacheDir option to control where the delta index lives.
  - type: fix
    description: Fixed a race where two parsers writing the cache at once produced a partial index.
---

## Delta cache

The parser now hashes each file and stores a small index. An unchanged corpus is
re-read from the index instead of being parsed again:

```ts
const releases = await parseChangelogDir('./.changeset', {
  cacheDir: '.cache/changeloom',
});
```

On our own 1,400-file fixture this drops a full parse from 412 ms to 4.6 ms.

## Diff attribution

When two changesets disagree about a release, the warning now names the file:

```
warning: release 2.1.0 has two summaries
  -> .changeset/brave-lions-sing.md
  -> .changeset/quiet-pandas-jump.md
```

## Fixes

The cache is written through a temporary file and renamed, so an interrupted write
can no longer leave a truncated index behind.
