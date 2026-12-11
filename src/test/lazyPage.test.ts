// Audit H5: after a new version is deployed, a missing page file reloads the
// app once instead of breaking it, and never loops.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isChunkLoadError, loadWithReload } from '@/lib/lazyPage';

const missing = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module: /assets/You-abc.js'));

describe('loading a page on demand', () => {
  const reload = vi.fn();
  beforeEach(() => {
    sessionStorage.clear();
    reload.mockReset();
    vi.stubGlobal('location', { ...window.location, reload });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('recognises a missing page file', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: x'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('boom'))).toBe(false);
  });

  it('returns the page when it loads', async () => {
    await expect(loadWithReload(async () => ({ default: 'page' }))).resolves.toEqual({ default: 'page' });
    expect(reload).not.toHaveBeenCalled();
  });

  it('reloads once when the page file is missing', async () => {
    void loadWithReload(missing);
    await new Promise(r => setTimeout(r, 0));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload again if it already tried (no loop)', async () => {
    sessionStorage.setItem('nuse:chunkReload', '1');
    await expect(loadWithReload(missing)).rejects.toThrow(/dynamically imported/);
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not reload while offline: the error screen offers to retry', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(loadWithReload(missing)).rejects.toThrow();
    expect(reload).not.toHaveBeenCalled();
  });

  it('lets other errors through untouched', async () => {
    await expect(loadWithReload(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    expect(reload).not.toHaveBeenCalled();
  });
});
