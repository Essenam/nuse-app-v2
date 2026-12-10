import { describe, it, expect, beforeEach, vi } from 'vitest';

const update = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ update: (v: unknown) => ({ eq: () => update(v) }) }) },
}));

import { cleanShopName, readShopName, saveShopName } from '@/lib/shopName';

beforeEach(() => { localStorage.clear(); update.mockReset(); });

describe('shop name', () => {
  it('trims, squashes spaces and caps at 60 characters', () => {
    expect(cleanShopName('  Boutique   Bonnets  ')).toBe('Boutique Bonnets');
    expect(cleanShopName('x'.repeat(80))).toHaveLength(60);
  });

  it('prefers the server value, else the phone copy', () => {
    localStorage.setItem('nuse:shopName:u1', 'Chez Ama');
    expect(readShopName('u1', { shop_name: 'Bonnets Marrons' })).toBe('Bonnets Marrons');
    expect(readShopName('u1', { shop_name: null })).toBe('Chez Ama');
  });

  it('keeps working before the column exists on the server', async () => {
    update.mockResolvedValue({ error: { code: 'PGRST204', message: "Could not find the 'shop_name' column" } });
    await saveShopName('u1', 'Bonnets Marrons');
    expect(readShopName('u1', null)).toBe('Bonnets Marrons');
  });

  it('reports other server errors', async () => {
    update.mockResolvedValue({ error: { code: '42501', message: 'permission denied' } });
    await expect(saveShopName('u1', 'X')).rejects.toBeTruthy();
  });

  it('clearing the name removes it', async () => {
    update.mockResolvedValue({ error: null });
    await saveShopName('u1', 'Chez Ama');
    await saveShopName('u1', '   ');
    expect(update).toHaveBeenLastCalledWith({ shop_name: null });
    expect(readShopName('u1', null)).toBe('');
  });
});
