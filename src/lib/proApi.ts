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
    .from('pro_lessons' as any)
    .select('*')
    .eq('active', true)
    .order('order_index');
  if (error) throw error;
  return (data ?? []) as unknown as ProLesson[];
}

/** Admin: get all lessons including inactive */
export async function getAllProLessons(): Promise<ProLesson[]> {
  const { data, error } = await supabase
    .from('pro_lessons' as any)
    .select('*')
    .order('order_index');
  if (error) throw error;
  return (data ?? []) as unknown as ProLesson[];
}

export async function upsertProLesson(lesson: Partial<ProLesson> & { id?: string }): Promise<void> {
  const { error } = await supabase
    .from('pro_lessons' as any)
    .upsert({ updated_at: new Date().toISOString(), ...lesson }, { onConflict: 'id' });
  if (error) throw error;
}

export async function deleteProLesson(id: string): Promise<void> {
  const { error } = await supabase.from('pro_lessons' as any).delete().eq('id', id);
  if (error) throw error;
}

// ── Goals ─────────────────────────────────────────────────────────────────────

export async function getProGoals(userId: string): Promise<ProGoal[]> {
  const { data, error } = await supabase
    .from('pro_goals' as any)
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []) as unknown as ProGoal[];
}

export async function upsertProGoal(goal: Omit<ProGoal, 'id' | 'created_at'>): Promise<void> {
  // Delete existing goal of same type for this user, then insert
  await supabase
    .from('pro_goals' as any)
    .delete()
    .eq('user_id', goal.user_id)
    .eq('type', goal.type);
  const { error } = await supabase.from('pro_goals' as any).insert(goal);
  if (error) throw error;
}

// ── Tier ─────────────────────────────────────────────────────────────────────

export async function setUserTier(userId: string, tier: 'free' | 'pro'): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ tier } as any)
    .eq('id', userId);
  if (error) throw error;
}
