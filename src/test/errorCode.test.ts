// Audit M2: the app recognises the daily-limit answer from a server function,
// whether it comes as data or as a 429 response, to show a clear message.
import { describe, expect, it } from 'vitest';
import { errorCodeFrom } from '@/lib/errors';
import { t } from '@/lib/i18n';

describe('server error codes', () => {
  it('reads the code from a non-2xx response (429 daily_limit)', async () => {
    const err = { name: 'FunctionsHttpError', context: new Response(JSON.stringify({ error: 'daily_limit' }), { status: 429 }) };
    expect(await errorCodeFrom(err, null)).toBe('daily_limit');
  });
  it('reads the code from the data', async () => {
    expect(await errorCodeFrom(null, { error: 'audio_too_large' })).toBe('audio_too_large');
  });
  it('gives nothing for a network failure', async () => {
    expect(await errorCodeFrom(new TypeError('Failed to fetch'), null)).toBeUndefined();
  });
  it('has a clear message in French', () => {
    localStorage.setItem('nuse_lang', 'fr');
    expect(t('aiDailyLimit')).toMatch(/Limite du jour/);
  });
});
