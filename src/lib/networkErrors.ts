export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (error instanceof TypeError) return true;
  const e = error && typeof error === 'object' ? error as { message?: unknown; details?: unknown } : {};
  return /failed to fetch|networkerror|network error|load failed|timeout|timed out|fetch failed|aborted/i.test(`${e.message ?? ''} ${e.details ?? ''}`);
}