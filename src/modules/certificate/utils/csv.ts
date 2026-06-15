/** Parse a "City, State, Country" location string into a [city, state, country] tuple. */
export function parseLocation(
  location: string | null,
): [string, string, string] {
  if (!location) return ['', '', ''];
  const parts = location.split(',').map((p) => p.trim());
  return [parts[0] || '', parts[1] || '', parts[2] || ''];
}

/** Format a date as `YYYY-MM-DD`. */
export function formatDate(date: Date): string {
  if (!date) return '';
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Escape a CSV field, quoting it when it contains commas, quotes, or newlines. */
export function escapeCsvField(field: string): string {
  if (field.includes(',') || field.includes('"') || field.includes('\n')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}
