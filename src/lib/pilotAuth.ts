import { supabase } from '@/integrations/supabase/client';
import { forgetRememberedUser } from '@/lib/rememberedUser';

// Sign-in lockout is handled entirely by the login-with-pin server function.

/** Log a PIN reset request so the admin sees it even if WhatsApp is not sent. */
export async function submitPinResetRequest(
  name: string,
  phone: string,
  note?: string,
): Promise<void> {
  const { error } = await supabase.from('pin_reset_requests').insert({
    name: name.trim().slice(0, 80),
    phone: phone.trim().slice(0, 30),
    note: note ? note.slice(0, 300) : null,
  });
  if (error) throw error;
}

export type PinResetRequest = {
  id: string;
  name: string;
  phone: string;
  note: string | null;
  status: string;
  created_at: string;
  handled_at: string | null;
};

/** Admin: pending + recent PIN reset requests. */
export async function listPinResetRequests(): Promise<PinResetRequest[]> {
  const { data, error } = await supabase
    .from('pin_reset_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as PinResetRequest[];
}

/** Admin: mark a reset request as handled. */
export async function markPinResetHandled(id: string): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('pin_reset_requests')
    .update({
      status: 'done',
      handled_at: new Date().toISOString(),
      handled_by: userData.user?.id ?? null,
    })
    .eq('id', id);
  if (error) throw error;
}

/** Delete the signed-in woman's own account and all of her data. */
export async function deleteMyAccount(): Promise<void> {
  const { data, error } = await supabase.functions.invoke('delete-my-account', { body: {} });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  // This phone should no longer offer her account at sign-in.
  forgetRememberedUser();
}
