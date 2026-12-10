export const DATA_BATCH_SIZE = 900;
export const HISTORY_PAGE_SIZE = 50;

export function countEntries(rows: { id?: string; entry_count?: number }[]): number {
  return rows.reduce((count, row) => count + (row.entry_count ?? 1), 0);
}

export async function readAllPages<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += DATA_BATCH_SIZE) {
    const { data, error } = await read(offset, offset + DATA_BATCH_SIZE - 1);
    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < DATA_BATCH_SIZE) return rows;
  }
}