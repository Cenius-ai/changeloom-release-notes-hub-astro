#!/usr/bin/env node
// Changeloom seed / corpus check.
//
// The release corpus is committed to the repository (src/content/releases/*.md), so
// seeding is a verification step rather than an insert: this script makes sure the
// directory exists, that every release file parses, and that its frontmatter satisfies
// the same rules the app enforces on the write path. It is safe to run any number of
// times and it never starts the HTTP server.

import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const releasesDir =
  process.env.CHANGELOOM_RELEASES_DIR || path.join(projectRoot, 'src', 'content', 'releases');

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PACKAGE_NAME = /^[a-z0-9][a-z0-9-]*$/;
const LABELS = new Set(['breaking', 'feature', 'fix']);

mkdirSync(releasesDir, { recursive: true });

const files = readdirSync(releasesDir)
  .filter((name) => name.endsWith('.md') && !name.startsWith('.'))
  .sort();

if (files.length === 0) {
  console.error(`seed: no release files found in ${releasesDir}`);
  process.exit(1);
}

const problems = [];
const packages = new Map();
const labelCounts = { breaking: 0, feature: 0, fix: 0 };
const seenSlugs = new Set();

for (const file of files) {
  const fullPath = path.join(releasesDir, file);
  const slug = file.slice(0, -3);
  const parsed = matter(readFileSync(fullPath, 'utf8'));
  const data = parsed.data ?? {};

  const fail = (message) => problems.push(`${file}: ${message}`);

  if (seenSlugs.has(slug)) fail('duplicate slug');
  seenSlugs.add(slug);

  if (typeof data.package !== 'string' || !PACKAGE_NAME.test(data.package)) {
    fail('package must be a lowercase slug');
  }
  if (typeof data.version !== 'string' || !SEMVER.test(data.version)) {
    fail('version must be semver');
  }
  // YAML resolves an unquoted `releaseDate: 2026-02-25` to a Date object; the app
  // normalises both forms, so the seed check does the same.
  const releaseDate =
    data.releaseDate instanceof Date
      ? data.releaseDate.toISOString().slice(0, 10)
      : typeof data.releaseDate === 'string'
        ? data.releaseDate.trim()
        : '';
  if (!ISO_DATE.test(releaseDate)) {
    fail('releaseDate must be an ISO date (YYYY-MM-DD)');
  }
  if (typeof data.title !== 'string' || data.title.trim().length < 3) {
    fail('title is required');
  }
  if (!Array.isArray(data.labels) || data.labels.length === 0) {
    fail('at least one label is required');
  } else {
    for (const label of data.labels) {
      if (!LABELS.has(label)) fail(`unknown label "${label}"`);
      else labelCounts[label] += 1;
    }
  }
  if (data.changes !== undefined && !Array.isArray(data.changes)) {
    fail('changes must be a list');
  }

  if (typeof data.package === 'string') {
    packages.set(data.package, (packages.get(data.package) ?? 0) + 1);
  }
}

if (problems.length > 0) {
  console.error('seed: the release corpus failed validation');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

const breakingPackages = new Set();
for (const file of files) {
  const data = matter(readFileSync(path.join(releasesDir, file), 'utf8')).data ?? {};
  if (Array.isArray(data.labels) && data.labels.includes('breaking') && typeof data.package === 'string') {
    breakingPackages.add(data.package);
  }
}

console.log(`seed: ${files.length} release files in ${releasesDir}`);
console.log(
  `seed: ${packages.size} packages — ${[...packages.entries()].map(([name, count]) => `${name} (${count})`).join(', ')}`,
);
console.log(
  `seed: labels — breaking ${labelCounts.breaking}, feature ${labelCounts.feature}, fix ${labelCounts.fix}`,
);
console.log(`seed: packages with a breaking release — ${[...breakingPackages].sort().join(', ') || 'none'}`);
console.log('seed: demo maintainer credential is configured through env vars and hashed with scrypt at boot');
console.log('seed: done — no server was started');
