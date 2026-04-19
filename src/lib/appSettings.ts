import { supabase } from '@/integrations/supabase/client';

export const SETTING_ADMIN_WHATSAPP = 'admin_whatsapp';
export const SETTING_ADMIN_NOTIFY_EMAIL = 'admin_notify_email';

export async function getSetting(key: string): Promise<string | null> {
  // Public/anon-safe path for the support WhatsApp number (used on the login/forgot-PIN screen).
  if (key === SETTING_ADMIN_WHATSAPP) {
    const { data, error } = await supabase.rpc('get_admin_whatsapp' as any);
    if (error) throw error;
    return (data as string | null) ?? null;
  }
  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const { error } = await supabase
    .from('app_settings')
    .upsert({ key, value }, { onConflict: 'key' });
  if (error) throw error;
}
