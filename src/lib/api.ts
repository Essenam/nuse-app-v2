import { supabase } from '@/integrations/supabase/client';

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
}) {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);
  if (error) throw error;
}

// Transactions
export async function getTransactions(userId: string) {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function saveTransaction(tx: {
  user_id: string;
  type: string;
  amount: number;
  description: string;
  category: string;
  date: string;
}) {
  const { error } = await supabase.from('transactions').insert(tx);
  if (error) throw error;
}

export async function updateTransaction(id: string, updates: {
  amount?: number;
  description?: string;
  category?: string;
}) {
  const { error } = await supabase
    .from('transactions')
    .update(updates)
    .eq('id', id);
  if (error) throw error;
}

export async function deleteTransaction(id: string) {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id);
  if (error) throw error;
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
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// Admin: get all transactions
export async function getAllTransactions() {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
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
