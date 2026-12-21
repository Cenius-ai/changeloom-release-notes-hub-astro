/** Shape the release form renders and re-renders after a validation failure. */
export interface ReleaseFormValues {
  package: string;
  version: string;
  releaseDate: string;
  title: string;
  summary: string;
  labels: string[];
  changes: Array<{ type: string; description: string }>;
  body: string;
}

export const BODY_TEMPLATE = `## Highlights

- Describe the user-visible change here.

## Upgrading

No action needed.
`;

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function emptyReleaseFormValues(): ReleaseFormValues {
  return {
    package: '',
    version: '',
    releaseDate: todayIso(),
    title: '',
    summary: '',
    labels: ['feature'],
    changes: [{ type: 'feature', description: '' }],
    body: BODY_TEMPLATE,
  };
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === 'string');
    return typeof first === 'string' ? first : '';
  }
  return '';
}

function asList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') return [value];
  return [];
}

/** Echoes exactly what the maintainer typed after a server-side validation failure. */
export function formValuesFromPayload(payload: Record<string, unknown>): ReleaseFormValues {
  const types = asList(payload.changeType);
  const descriptions = asList(payload.changeDescription);
  const changes: Array<{ type: string; description: string }> = [];
  const rowCount = Math.max(types.length, descriptions.length);
  for (let index = 0; index < rowCount; index += 1) {
    const description = descriptions[index] ?? '';
    const type = types[index] ?? 'feature';
    if (!description && !types[index]) continue;
    changes.push({ type, description });
  }

  return {
    package: asText(payload.package),
    version: asText(payload.version),
    releaseDate: asText(payload.releaseDate),
    title: asText(payload.title),
    summary: asText(payload.summary),
    labels: asList(payload.labels),
    changes,
    body: asText(payload.body),
  };
}
