/**
 * Make one CSV cell safe to open in Excel / Google Sheets / LibreOffice.
 * - Wraps the value in quotes and doubles inner quotes.
 * - Prefixes values that start with a formula trigger (= + - @ tab, CR) with an
 *   apostrophe so the spreadsheet shows them as text instead of running them.
 */
export function csvCell(value: unknown): string {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function csvRow(values: unknown[]): string {
  return values.map(csvCell).join(',');
}
