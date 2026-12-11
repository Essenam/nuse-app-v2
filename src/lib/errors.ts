export type ToastFn = ReturnType<typeof import('@/hooks/use-toast').useToast>['toast'];

export function errorMessage(error: unknown, fallback = ''): string {
  if (error instanceof Error) return error.message || fallback;
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') return error.message || fallback;
  return fallback;
}

export function errorName(error: unknown): string {
  return error && typeof error === 'object' && 'name' in error && typeof error.name === 'string' ? error.name : '';
}
// The error code a server function sent back ("daily_limit", ...), whether it
// came in the data or in a non-2xx response.
export async function errorCodeFrom(err: unknown, data: unknown): Promise<string | undefined> {
  if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') return data.error;
  const ctx = err && typeof err === 'object' && 'context' in err ? err.context as Response | undefined : undefined;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json();
      if (body?.error) return body.error as string;
    } catch { /* not JSON */ }
  }
  return undefined;
}
