import { supabase } from '@/integrations/supabase/client';

export type LockStatus = { locked: boolean; seconds_left: number; fails: number };

const EMPTY: LockStatus = { locked: false, seconds_left: 0, fails: 0 };

function normalize(data: unknown): LockStatus {
  const d = (data ?? {}) as Partial<LockStatus>;
  return {
    locked: !!d.locked,
    seconds_left: Number(d.seconds_left ?? 0),
    fails: Number(d.fails ?? 0),
  };
}

/** Server-side lockout state for a phone number (before attempting sign-in). */
export async function getLoginLockStatus(phone: string): Promise<LockStatus> {
  const { data, error } = await supabase.rpc('login_attempt_status', { _phone: phone });
  if (error) return EMPTY;
  return normalize(data);
}

/** Record a wrong PIN. Returns the resulting lock state. */
export async function recordLoginFailure(phone: string): Promise<LockStatus> {
  const { data, error } = await supabase.rpc('record_login_failure', { _phone: phone });
  if (error) return EMPTY;
  return normalize(data);
}

/** Clear the counter after a successful sign-in. */
export async function clearLoginAttempts(phone: string): Promise<void> {
  await supabase.rpc('clear_login_attempts', { _phone: phone });
}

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
  if ((data as any)?.error) throw new Error((data as any).error);
}
