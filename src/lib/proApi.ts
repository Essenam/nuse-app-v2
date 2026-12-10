import { supabase } from '@/integrations/supabase/client';

export interface ProLesson {
  id: string;
  title_fr: string;
  title_en: string;
  description_fr: string;
  description_en: string;
  video_url: string | null;
  thumbnail_url: string | null;
  duration_label: string;
  tags: string[];
  order_index: number;
  active: boolean;
  created_at: string;
}

export interface ProGoal {
  id: string;
  user_id: string;
  type: 'weekly_sales' | 'monthly_sales' | 'monthly_savings' | 'monthly_profit';
  target: number;
  created_at: string;
}

// ── Lessons ──────────────────────────────────────────────────────────────────

export async function getProLessons(): Promise<ProLesson[]> {
  const { data, error } = await supabase
    .from('pro_lessons')
    .select('*')
    .eq('active', true)
    .order('order_index');
  if (error) throw error;
  return (data ?? []) as unknown as ProLesson[];
}

/** Admin: get all lessons including inactive */
export async function getAllProLessons(): Promise<ProLesson[]> {
  const { data, error } = await supabase
    .from('pro_lessons')
    .select('*')
    .order('order_index');
  if (error) throw error;
  return (data ?? []) as unknown as ProLesson[];
}

export async function upsertProLesson(lesson: Partial<ProLesson> & { id?: string }): Promise<void> {
  const query = supabase.from('pro_lessons');
  const row = { ...lesson, updated_at: new Date().toISOString() };
  const result = lesson.id
    ? await query.update(row).eq('id', lesson.id)
    : await query.insert({ ...row, title_fr: lesson.title_fr ?? '', title_en: lesson.title_en ?? '' });
  const { error } = result;
  if (error) throw error;
}

export async function deleteProLesson(id: string): Promise<void> {
  const { error } = await supabase.from('pro_lessons').delete().eq('id', id);
  if (error) throw error;
}

// ── Goals ─────────────────────────────────────────────────────────────────────

export async function getProGoals(userId: string): Promise<ProGoal[]> {
  const { data, error } = await supabase
    .from('pro_goals')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []) as unknown as ProGoal[];
}

export async function upsertProGoal(goal: Omit<ProGoal, 'id' | 'created_at'>): Promise<void> {
  const { error } = await supabase.from('pro_goals').upsert(goal, { onConflict: 'user_id,type' });
  if (error) throw error;
}

// ── Tier ─────────────────────────────────────────────────────────────────────

export async function setUserTier(userId: string, tier: 'free' | 'pro'): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ tier })
    .eq('id', userId);
  if (error) throw error;
}
