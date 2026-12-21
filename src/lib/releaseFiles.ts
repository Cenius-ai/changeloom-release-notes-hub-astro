import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { releasesDir } from './paths';
import {
  parseReleaseFrontmatter,
  type FieldErrors,
  type ReleaseFrontmatter,
  type ReleaseRecord,
} from './schema';

/**
 * File-backed persistence for releases — the only write path in the app.
 *
 * Every write:
 *  1. validates the frontmatter against the shared Zod schema,
 *  2. reads the existing file with gray-matter (so the Markdown body survives),
 *  3. writes to a temporary file and renames it, so a failure never leaves a
 *     partial or body-less release on disk.
 */

const SLUG_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;
const MARKDOWN_EXTENSION = '.md';

export class ReleaseValidationError extends Error {
  readonly fieldErrors: FieldErrors;

  constructor(fieldErrors: FieldErrors, message = 'The release failed validation.') {
    super(message);
    this.name = 'ReleaseValidationError';
    this.fieldErrors = fieldErrors;
  }
}

export class ReleaseNotFoundError extends Error {
  constructor(slug: string) {
    super(`No release exists for slug "${slug}".`);
    this.name = 'ReleaseNotFoundError';
  }
}

export class ReleaseConflictError extends Error {
  constructor(slug: string) {
    super(`A release already exists for slug "${slug}".`);
    this.name = 'ReleaseConflictError';
  }
}

export class InvalidSlugError extends Error {
  constructor(slug: string) {
    super(`"${slug}" is not a valid release slug.`);
    this.name = 'InvalidSlugError';
  }
}

export function assertValidSlug(slug: string): string {
  if (!SLUG_PATTERN.test(slug) || slug.includes('..') || slug.length > 120) {
    throw new InvalidSlugError(slug);
  }
  return slug;
}

/** Deterministic slug from package + version: `changeloom-core-2.1.0`. */
export function releaseSlug(packageName: string, version: string): string {
  const slug = `${packageName}-${version}`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
  return assertValidSlug(slug);
}

function filePathFor(slug: string): string {
  return path.join(releasesDir(), `${assertValidSlug(slug)}${MARKDOWN_EXTENSION}`);
}

function ensureReleasesDir(): string {
  const dir = releasesDir();
  mkdirSync(dir, { recursive: true });
  return dir;
}

function serialise(frontmatter: ReleaseFrontmatter, body: string): string {
  const normalisedBody = body.replace(/\r\n/g, '\n').trimEnd();
  const document = matter.stringify(normalisedBody ? `${normalisedBody}\n` : '', {
    package: frontmatter.package,
    version: frontmatter.version,
    releaseDate: frontmatter.releaseDate,
    title: frontmatter.title,
    ...(frontmatter.summary ? { summary: frontmatter.summary } : {}),
    labels: frontmatter.labels,
    changes: frontmatter.changes,
  });
  return document;
}

function writeAtomically(slug: string, contents: string): void {
  const target = filePathFor(slug);
  const temp = path.join(path.dirname(target), `.${slug}.${process.pid}.tmp`);
  try {
    writeFileSync(temp, contents, 'utf8');
    renameSync(temp, target);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
}

export function readRelease(slug: string): ReleaseRecord | null {
  assertValidSlug(slug);
  const file = filePathFor(slug);

  let raw: string;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }

  const parsed = matter(raw);
  const validated = parseReleaseFrontmatter(parsed.data);
  if (!validated.ok) {
    throw new ReleaseValidationError(
      validated.errors,
      `Release file "${slug}.md" does not match the release schema.`,
    );
  }

  return { ...validated.data, slug, body: parsed.content };
}

export function listReleaseSlugs(): string[] {
  const dir = releasesDir();
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  return entries
    .filter((name) => name.endsWith(MARKDOWN_EXTENSION) && !name.startsWith('.'))
    .map((name) => name.slice(0, -MARKDOWN_EXTENSION.length))
    .filter((slug) => SLUG_PATTERN.test(slug))
    .sort();
}

export function listReleases(): ReleaseRecord[] {
  const records: ReleaseRecord[] = [];
  for (const slug of listReleaseSlugs()) {
    const record = readRelease(slug);
    if (record) records.push(record);
  }
  return records;
}

export interface WriteReleaseInput {
  frontmatter: unknown;
  body: string;
}

export function createRelease(input: WriteReleaseInput): ReleaseRecord {
  const validated = parseReleaseFrontmatter(input.frontmatter);
  if (!validated.ok) throw new ReleaseValidationError(validated.errors);

  const slug = releaseSlug(validated.data.package, validated.data.version);
  ensureReleasesDir();
  if (readRelease(slug)) throw new ReleaseConflictError(slug);

  writeAtomically(slug, serialise(validated.data, input.body));
  return { ...validated.data, slug, body: input.body };
}

export interface UpdateReleaseInput {
  slug: string;
  frontmatter: unknown;
  /** Omit (or pass undefined) to keep the Markdown body byte-identical. */
  body?: string;
}

export function updateRelease(input: UpdateReleaseInput): ReleaseRecord {
  const existing = readRelease(input.slug);
  if (!existing) throw new ReleaseNotFoundError(input.slug);

  const validated = parseReleaseFrontmatter(input.frontmatter);
  if (!validated.ok) throw new ReleaseValidationError(validated.errors);

  const nextSlug = releaseSlug(validated.data.package, validated.data.version);
  const nextBody = input.body === undefined ? existing.body : input.body;

  writeAtomically(nextSlug, serialise(validated.data, nextBody));
  if (nextSlug !== existing.slug) {
    rmSync(filePathFor(existing.slug), { force: true });
  }

  return { ...validated.data, slug: nextSlug, body: nextBody };
}

export function deleteRelease(slug: string): boolean {
  assertValidSlug(slug);
  const file = filePathFor(slug);
  try {
    rmSync(file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}
