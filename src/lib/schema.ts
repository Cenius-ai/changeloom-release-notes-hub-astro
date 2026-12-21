import { z } from 'astro/zod';

/**
 * The release frontmatter contract.
 *
 * The same schema validates the content collection read path (src/content.config.ts)
 * and every write from the dashboard or the /api endpoints, so a hand-edited file and
 * a maintainer-published file are held to identical rules.
 */

export const LABELS = ['breaking', 'feature', 'fix'] as const;
export type Label = (typeof LABELS)[number];

export const LABEL_TEXT: Record<Label, string> = {
  breaking: 'Breaking',
  feature: 'Feature',
  fix: 'Fix',
};

export const LABEL_DESCRIPTION: Record<Label, string> = {
  breaking: 'Requires an upgrade step or a code change',
  feature: 'New capability, backwards compatible',
  fix: 'Bug fix, no API change',
};

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PACKAGE_NAME = /^[a-z0-9][a-z0-9-]*$/;

export function isValidSemver(value: string): boolean {
  return SEMVER.test(value);
}

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  // Reject 2026-02-31 style rollovers.
  return parsed.toISOString().slice(0, 10) === value;
}

export const changeSchema = z.object({
  type: z.enum(LABELS),
  description: z
    .string()
    .trim()
    .min(3, 'Each change needs a short description (3 characters or more).')
    .max(400, 'Keep change descriptions under 400 characters.'),
});

export const releaseSchema = z.object({
  package: z
    .string()
    .trim()
    .min(2, 'Package name is required.')
    .max(64, 'Package names are limited to 64 characters.')
    .regex(PACKAGE_NAME, 'Use a lowercase package slug such as changeloom-core.'),
  version: z
    .string()
    .trim()
    .regex(SEMVER, 'Version must be semver, for example 2.1.0.'),
  // YAML resolves an unquoted `releaseDate: 2026-02-25` to a Date object, while
  // gray-matter quotes the value on the write path. Both are normalised to ISO-8601.
  releaseDate: z.preprocess(
    (value) => {
      if (value instanceof Date) return value.toISOString().slice(0, 10);
      if (typeof value === 'string') return value.trim();
      return value;
    },
    z.string().refine(isIsoDate, 'Release date must be a real calendar date (YYYY-MM-DD).'),
  ),
  title: z
    .string()
    .trim()
    .min(3, 'Give the release a title (3 characters or more).')
    .max(120, 'Titles are limited to 120 characters.'),
  summary: z.string().trim().max(280, 'Summaries are limited to 280 characters.').optional(),
  labels: z
    .array(z.enum(LABELS))
    .min(1, 'Choose at least one label: breaking, feature or fix.')
    .max(3, 'Only breaking, feature and fix labels exist.'),
  changes: z.array(changeSchema).max(50, 'List at most 50 individual changes.').default([]),
});

export type ReleaseFrontmatter = z.infer<typeof releaseSchema>;

export interface ReleaseRecord extends ReleaseFrontmatter {
  /** File name without the .md extension; URL segment for /releases/[slug]. */
  slug: string;
  /** Raw Markdown body, preserved verbatim when frontmatter is edited. */
  body: string;
}

export type FieldErrors = Record<string, string>;

/**
 * Flattens a Zod error into `{ field: message }` for inline form display.
 */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'form';
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function parseReleaseFrontmatter(input: unknown):
  | { ok: true; data: ReleaseFrontmatter }
  | { ok: false; errors: FieldErrors } {
  const result = releaseSchema.safeParse(input);
  if (!result.success) {
    return { ok: false, errors: toFieldErrors(result.error) };
  }
  return { ok: true, data: result.data };
}
