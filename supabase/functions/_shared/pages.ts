// Read every row of a query, page by page (audit M3).
// The API returns at most 1,000 rows per request, so a single request would
// silently miss the oldest or newest entries of the most active users.
// The query must have a stable order so no row is skipped or read twice.
export const PAGE_SIZE = 1000;

export async function readAllPages<T>(
  read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  pageSize = PAGE_SIZE,
): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await read(offset, offset + pageSize - 1);
    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}
