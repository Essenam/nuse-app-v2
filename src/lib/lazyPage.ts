// Load a page only when it is opened (audit H5), so the first screen
// downloads much less on slow networks.
//
// After a new version is deployed, an open app can ask for a page file that
// no longer exists. In that case the app reloads once to pick up the new
// version, instead of showing an error.
import { lazy, type ComponentType } from 'react';

const RELOAD_FLAG = 'nuse:chunkReload';

export function isChunkLoadError(err: unknown): boolean {
  const msg = String((err as Error)?.message ?? err ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk \S+ failed/i.test(msg);
}

export async function loadWithReload<T>(factory: () => Promise<T>): Promise<T> {
  try {
    const mod = await factory();
    sessionStorage.removeItem(RELOAD_FLAG);
    return mod;
  } catch (err) {
    if (isChunkLoadError(err) && navigator.onLine && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1');
      window.location.reload();
      // Keep React waiting while the page reloads.
      return new Promise<T>(() => {});
    }
    throw err;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPage<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(() => loadWithReload(factory));
}
