import { supabase } from '@/integrations/supabase/client';
import { enqueue, makePendingId, isOffline, isPending, type PendingOp, type PendingStockSale } from '@/lib/offlineQueue';
import { isNetworkError } from './networkErrors';
import { readAllPages, HISTORY_PAGE_SIZE } from './pagination';
export { isNetworkError } from './networkErrors';

// Pending transaction helpers
// A transaction is "pending" when its description starts with a [bracket prefix]
// e.g. "[Pending receipt] tomatoes" or "[Reçu en attente] tomates"
export function isPendingTx(tx: { description?: string | null }): boolean {
  return Boolean(tx.description?.match(/^\[.+?\]/));
}
export function stripPendingPrefix(desc: string | null | undefined): string {
  return (desc || '').replace(/^\[.+?\]\s*/, '').trim();
}
export async function resolvePendingTx(id: string, description: string | null | undefined) {
  const cleaned = stripPendingPrefix(description);
  await updateTransaction(id, { description: cleaned });
}

// Profile
export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, updates: {
  name?: string;
  phone?: string;
  business_types?: string[];
  work_location?: string;
  onboarding_complete?: boolean;
  language?: string;
  currency?: string;
  consent_at?: string;
  consent_version?: string;
}) {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);
  if (error) throw error;
}

// Transactions
export async function getTransactions(userId: string, range?: { from: string; to: string }) {
  return readAllPages((from, to) => {
    let query = supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false }).order('id', { ascending: false });
    if (range) query = query.gte('date', range.from).lte('date', range.to);
    return query.range(from, to);
  });
}

export async function getTransactionPage(userId: string, offset = 0, size = HISTORY_PAGE_SIZE) {
  const { data, error } = await supabase.from('transactions').select('*').eq('user_id', userId)
    .order('date', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + size - 1);
  if (error) throw error;
  return data ?? [];
}

export async function getTransactionOverview(userId: string) {
  return readAllPages((from, to) => supabase.rpc('transaction_overview', { _user_id: userId }).range(from, to));
}

export async function getAllTransactionOverview() {
  return readAllPages((from, to) => supabase.rpc('transaction_overview').range(from, to));
}

export type NewTx = {
  id?: string;
  user_id: string;
  type: string;
  amount: number;
  description: string;
  category: string;
  date: string;
};

// A connectivity problem (worth retrying) vs. a real rejection by the server
// (must be surfaced, retrying will never help).

// Result tells the caller whether the row actually reached the server.
// A selected stock sale travels with its transaction so it cannot sync alone.
export async function saveTransaction(tx: NewTx, stockSale?: PendingStockSale): Promise<{ queued: boolean }> {
  // Client-generated id makes the insert idempotent: a retry after a lost
  // response writes the same row instead of a duplicate.
  const row = { ...tx, id: tx.id ?? crypto.randomUUID() };
  const queueInsert = async () => {
    const op: PendingOp = { id: makePendingId(), kind: 'insert', payload: row, stockSale, createdAt: Date.now() };
    await enqueue(op);
    return { queued: true };
  };

  if (isOffline()) return queueInsert();
  try {
    const { error } = await supabase.from('transactions').insert(row);
    if (error) throw error;
    return { queued: false };
  } catch (e) {
    if (isNetworkError(e)) return queueInsert();
    // Real rejection — never pretend it was saved
    throw e;
  }
}

export async function updateTransaction(id: string, updates: {
  amount?: number;
  description?: string;
  category?: string;
}) {
  if (isPending(id)) {
    // Row only exists locally — nothing to update server-side yet
    return;
  }
  if (isOffline()) {
    await enqueue({ id: makePendingId(), kind: 'update', rowId: id, payload: updates, createdAt: Date.now() });
    return;
  }
  try {
    const { error } = await supabase
      .from('transactions')
      .update(updates)
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    await enqueue({ id: makePendingId(), kind: 'update', rowId: id, payload: updates, createdAt: Date.now() });
  }
}

export async function deleteTransaction(id: string) {
  if (isPending(id)) return; // local-only row, caller removes from cache
  if (isOffline()) {
    await enqueue({ id: makePendingId(), kind: 'delete', rowId: id, createdAt: Date.now() });
    return;
  }
  try {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    await enqueue({ id: makePendingId(), kind: 'delete', rowId: id, createdAt: Date.now() });
  }
}

// Lesson Progress
export async function getLessonProgress(userId: string) {
  const { data, error } = await supabase
    .from('lesson_progress')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  return data || [];
}

export async function saveLessonProgress(userId: string, lessonId: string, completed: boolean, quizScore: number) {
  const { error } = await supabase
    .from('lesson_progress')
    .upsert({
      user_id: userId,
      lesson_id: lessonId,
      completed,
      quiz_score: quizScore,
    }, { onConflict: 'user_id,lesson_id' });
  if (error) throw error;
}

// Admin: get all profiles
export async function getAllProfiles() {
  return readAllPages((from, to) => supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to));
}

// Admin: get all transactions
export async function getAllTransactions() {
  return readAllPages((from, to) => supabase
    .from('transactions')
    .select('*')
    .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to));
}

// Admin: get all roles
export async function getAllRoles() {
  const { data, error } = await supabase
    .from('user_roles')
    .select('*');
  if (error) throw error;
  return data || [];
}

// Admin: add/remove role
export async function addRole(userId: string, role: 'admin' | 'user') {
  const { error } = await supabase
    .from('user_roles')
    .insert({ user_id: userId, role });
  if (error) throw error;
}

export async function removeRole(userId: string, role: 'admin' | 'user') {
  const { error } = await supabase
    .from('user_roles')
    .delete()
    .eq('user_id', userId)
    .eq('role', role);
  if (error) throw error;
}

// Custom categories
export async function getCustomCategories() {
  const { data, error } = await supabase
    .from('custom_categories')
    .select('*')
    .order('sort_order');
  if (error) throw error;
  return data || [];
}

export async function addCustomCategory(cat: {
  type: string;
  category_id: string;
  icon: string;
  label_key: string;
  sort_order: number;
}) {
  const { error } = await supabase.from('custom_categories').insert(cat);
  if (error) throw error;
}

export async function updateCustomCategory(id: string, updates: {
  icon?: string;
  label_key?: string;
  sort_order?: number;
}) {
  const { error } = await supabase
    .from('custom_categories')
    .update(updates)
    .eq('id', id);
  if (error) throw error;
}

export async function deleteCustomCategory(id: string) {
  const { error } = await supabase
    .from('custom_categories')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// Admin: get all lesson progress
export async function getAllLessonProgress() {
  const { data, error } = await supabase
    .from('lesson_progress')
    .select('*');
  if (error) throw error;
  return data || [];
}

// Admin: create user via edge function (returns generated PIN)
export async function adminCreateUser(name: string, phone: string): Promise<{ pin: string }> {
  const { data, error } = await supabase.functions.invoke('admin-create-user', {
    body: { action: 'create', name, phone },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return { pin: data.pin };
}

// Admin: reset a user's PIN
export async function adminResetPin(userId: string): Promise<{ pin: string }> {
  const { data, error } = await supabase.functions.invoke('admin-create-user', {
    body: { action: 'reset', user_id: userId },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return { pin: data.pin };
}

// Admin: fully delete a user (auth + profile + roles)
export async function adminDeleteUser(userId: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke('admin-create-user', {
    body: { action: 'delete', user_id: userId },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
}

// Admin: one-off cleanup — rotates the internal Supabase Auth password on any
// account that predates the pin_credentials table, so the old guessable
// nuse_<pin> password stops working. Idempotent; only touches the Auth
// password field, never app data.
export async function adminRotateLegacyPasswords(): Promise<{ rotated: number; failed: number }> {
  const { data, error } = await supabase.functions.invoke('admin-create-user', {
    body: { action: 'rotate_legacy_passwords' },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return { rotated: data.rotated ?? 0, failed: data.failed ?? 0 };
}

