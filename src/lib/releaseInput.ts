import { LABELS } from './schema';

/**
 * Normalises the payload a form or API client sends into a release frontmatter
 * object plus a Markdown body. Nothing here is trusted: the result is always run
 * through the shared Zod schema before it can reach the filesystem.
 */

function firstString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === 'string');
    return typeof first === 'string' ? first : '';
  }
  return '';
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') return [value];
  return [];
}

function normaliseLabels(value: unknown): string[] {
  const known = new Set<string>(LABELS);
  const raw = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : typeof value === 'string'
      ? value.split(',')
      : [];
  const seen = new Set<string>();
  for (const entry of raw) {
    const label = entry.trim().toLowerCase();
    if (known.has(label)) seen.add(label);
  }
  return LABELS.filter((label) => seen.has(label));
}

interface RawChange {
  type?: unknown;
  description?: unknown;
}

function normaliseChanges(payload: Record<string, unknown>): Array<{ type: string; description: string }> {
  const value = payload.changes;

  if (Array.isArray(value)) {
    return value
      .filter((item): item is RawChange => typeof item === 'object' && item !== null)
      .map((item) => ({
        type: firstString(item.type) || 'feature',
        description: firstString(item.description),
      }))
      .filter((change) => change.description.trim().length > 0);
  }

  // Repeated form fields: changeType / changeDescription pair up by index.
  const types = toStringArray(payload.changeType);
  const descriptions = toStringArray(payload.changeDescription);
  const rows: Array<{ type: string; description: string }> = [];
  const rowCount = Math.max(types.length, descriptions.length);
  for (let index = 0; index < rowCount; index += 1) {
    const description = (descriptions[index] ?? '').trim();
    if (!description) continue;
    rows.push({ type: (types[index] ?? 'feature').trim() || 'feature', description });
  }
  return rows;
}

export interface ReleaseInput {
  frontmatter: Record<string, unknown>;
  body: string;
}

export function releaseInputFromPayload(payload: Record<string, unknown>): ReleaseInput {
  const nested = payload.frontmatter;
  const frontmatterSource =
    typeof nested === 'object' && nested !== null ? (nested as Record<string, unknown>) : payload;

  const summary = firstString(frontmatterSource.summary).trim();
  const frontmatter: Record<string, unknown> = {
    package: firstString(frontmatterSource.package).trim(),
    version: firstString(frontmatterSource.version).trim(),
    releaseDate: firstString(frontmatterSource.releaseDate).trim(),
    title: firstString(frontmatterSource.title).trim(),
    labels: normaliseLabels(frontmatterSource.labels),
    changes: normaliseChanges(frontmatterSource),
  };
  if (summary) frontmatter.summary = summary;

  const bodySource = firstString(payload.body) || firstString(payload.content);
  return { frontmatter, body: bodySource.replace(/\r\n/g, '\n') };
}

/** True when a payload explicitly carries a Markdown body field. */
export function payloadHasBody(payload: Record<string, unknown>): boolean {
  return typeof payload.body === 'string' || typeof payload.content === 'string';
}
