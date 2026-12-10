export type ToastFn = ReturnType<typeof import('@/hooks/use-toast').useToast>['toast'];

export function errorMessage(error: unknown, fallback = ''): string {
  if (error instanceof Error) return error.message || fallback;
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') return error.message || fallback;
  return fallback;
}

export function errorName(error: unknown): string {
  return error && typeof error === 'object' && 'name' in error && typeof error.name === 'string' ? error.name : '';
}