// Explicit fields instead of dateStyle / timeStyle, which older Hermes builds don't support.
const dueFormatter = new Intl.DateTimeFormat('ro-RO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Formats an ISO date in the device's time zone, e.g. "14 oct. 2026, 18:30". */
export function formatDue(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : dueFormatter.format(date);
}

/**
 * „1 activitate”, „5 activități”, „20 de activități”: the Romanian plural with a number.
 * „de” comes after 20, 21… 100, 120…, but not after 101–119.
 */
export function countLabel(count: number, one: string, many: string): string {
  if (count === 1) return `1 ${one}`;
  const lastTwo = count % 100;
  const de = count !== 0 && (lastTwo === 0 || lastTwo >= 20) ? 'de ' : '';
  return `${count} ${de}${many}`;
}
