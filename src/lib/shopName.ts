// Optional shop name ("Boutique Bonnets Marrons").
// Saved in profiles.shop_name. Until that column exists on the server
// (migration 20261210120000_profile_shop_name.sql), it is kept on the phone.
import { supabase } from '@/integrations/supabase/client';

const LOCAL = 'nuse:shopName';

type WithShop = { shop_name?: string | null } | null | undefined;

export function cleanShopName(v: string): string {
  return v.replace(/\s+/g, ' ').trim().slice(0, 60);
}

export function readShopName(userId: string | undefined, profile: WithShop): string {
  const fromDb = profile?.shop_name?.trim();
  if (fromDb) return fromDb;
  if (!userId) return '';
  try { return localStorage.getItem(`${LOCAL}:${userId}`) ?? ''; } catch { return ''; }
}

function isMissingColumn(e: { code?: string; message?: string } | null): boolean {
  if (!e) return false;
  return e.code === '42703' || e.code === 'PGRST204' || /shop_name/.test(e.message ?? '');
}

export async function saveShopName(userId: string, value: string): Promise<void> {
  const v = cleanShopName(value);
  try {
    if (v) localStorage.setItem(`${LOCAL}:${userId}`, v);
    else localStorage.removeItem(`${LOCAL}:${userId}`);
  } catch { /* ignore */ }
  const { error } = await supabase.from('profiles').update({ shop_name: v || null }).eq('id', userId);
  if (error && !isMissingColumn(error)) throw error;
}
