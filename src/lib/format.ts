const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const RELATIVE_FORMATTER = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "14 Oct 2026" — stable, UTC, independent of the host locale. */
export function formatDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return DATE_FORMATTER.format(parsed);
}

/** Clamped human time: never "in -3 days" or "-1 days ago". */
export function formatRelative(isoDate: string, now: Date = new Date()): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return '';

  const dayMs = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((parsed.getTime() - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / dayMs);

  if (diffDays === 0) return 'today';
  if (diffDays === -1) return 'yesterday';
  if (diffDays === 1) return 'tomorrow';
  if (Math.abs(diffDays) < 30) return RELATIVE_FORMATTER.format(diffDays, 'day');
  if (Math.abs(diffDays) < 365) return RELATIVE_FORMATTER.format(Math.round(diffDays / 30), 'month');
  return RELATIVE_FORMATTER.format(Math.round(diffDays / 365), 'year');
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
