// Learning programs: Program → Chapters → Lessons → Final test → Certificate.
// All content lives in the database so staff can edit it from Admin.
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesUpdate, TablesInsert } from '@/integrations/supabase/types';

export type Program = Tables<'learning_programs'>;
export type Chapter = Tables<'learning_chapters'>;
export type Lesson = Tables<'learning_lessons'>;
export type Question = Tables<'learning_questions'>;
export type Certificate = Tables<'learning_certificates'>;
export type Lang = 'fr' | 'en';

export interface ProgramTree {
  program: Program;
  chapters: (Chapter & { lessons: (Lesson & { questions: Question[] })[] })[];
}

/** Pick the French or English version of a field, falling back to the other one. */
export function pick<T extends Record<string, unknown>>(row: T, field: string, lang: Lang): string {
  const v = row[`${field}_${lang}`];
  if (typeof v === 'string' && v.trim()) return v;
  const fallback = row[`${field}_${lang === 'fr' ? 'en' : 'fr'}`];
  return typeof fallback === 'string' ? fallback : '';
}
export function pickArr<T extends Record<string, unknown>>(row: T, field: string, lang: Lang): string[] {
  const v = row[`${field}_${lang}`];
  const fallback = row[`${field}_${lang === 'fr' ? 'en' : 'fr'}`];
  const result = Array.isArray(v) && v.length ? v : fallback;
  return Array.isArray(result) ? result.filter((item): item is string => typeof item === 'string') : [];
}

export async function loadProgramTree(opts: { includePlanned?: boolean } = {}): Promise<ProgramTree | null> {
  const { data: programs, error } = await supabase.from('learning_programs').select('*').eq('active', true).order('sort_order').limit(1);
  if (error) throw error;
  const program = programs?.[0];
  if (!program) return null;
  const { data: chapters, error: e2 } = await supabase.from('learning_chapters').select('*').eq('program_id', program.id).order('sort_order');
  if (e2) throw e2;
  const chapterIds = (chapters ?? []).map(c => c.id);
  let lq = supabase.from('learning_lessons').select('*').in('chapter_id', chapterIds.length ? chapterIds : ['00000000-0000-0000-0000-000000000000']).order('sort_order');
  if (!opts.includePlanned) lq = lq.eq('status', 'published');
  const { data: lessons, error: e3 } = await lq;
  if (e3) throw e3;
  const lessonIds = (lessons ?? []).map(l => l.id);
  const { data: questions, error: e4 } = await supabase.from('learning_questions').select('*')
    .in('lesson_id', lessonIds.length ? lessonIds : ['00000000-0000-0000-0000-000000000000']).order('sort_order');
  if (e4) throw e4;
  return {
    program,
    chapters: (chapters ?? []).map(c => ({
      ...c,
      lessons: (lessons ?? []).filter(l => l.chapter_id === c.id).map(l => ({
        ...l, questions: (questions ?? []).filter(q => q.lesson_id === l.id),
      })),
    })),
  };
}

// ---------- Pure rules (tested) ----------

export type LessonState = 'todo' | 'started' | 'done';
export interface ProgressRow { lesson_id: string; completed: boolean }

export function lessonState(lessonKey: string, progress: ProgressRow[]): LessonState {
  const row = progress.find(p => p.lesson_id === lessonKey);
  if (!row) return 'todo';
  return row.completed ? 'done' : 'started';
}

export function flatLessons(tree: ProgramTree) {
  return tree.chapters.flatMap(c => c.lessons.filter(l => l.status === 'published'));
}

/** First lesson in path order that is not finished (started ones come first). */
export function nextLesson(tree: ProgramTree, progress: ProgressRow[]) {
  const all = flatLessons(tree);
  return all.find(l => lessonState(l.lesson_key, progress) === 'started')
    ?? all.find(l => lessonState(l.lesson_key, progress) === 'todo')
    ?? null;
}

export function chapterComplete(ch: ProgramTree['chapters'][number], progress: ProgressRow[]) {
  const pub = ch.lessons.filter(l => l.status === 'published');
  return pub.length > 0 && pub.every(l => lessonState(l.lesson_key, progress) === 'done');
}

export function requiredRemaining(tree: ProgramTree, progress: ProgressRow[]) {
  return flatLessons(tree).filter(l => l.required && lessonState(l.lesson_key, progress) !== 'done');
}

export function finalQuestions(tree: ProgramTree) {
  return flatLessons(tree).flatMap(l => l.questions.filter(q => q.in_final));
}

/** Same rule as the server: score × 100 ≥ pass% × total. */
export function isPassing(score: number, total: number, passPercent: number) {
  return total > 0 && score * 100 >= passPercent * total;
}

export function minCorrectToPass(total: number, passPercent: number) {
  return Math.ceil((passPercent * total) / 100);
}

// ---------- User actions ----------

export async function markLessonStarted(userId: string, lessonKey: string, progress: ProgressRow[]) {
  if (progress.some(p => p.lesson_id === lessonKey)) return;
  const { error } = await supabase.from('lesson_progress').insert({ user_id: userId, lesson_id: lessonKey, completed: false, quiz_score: null });
  if (error && error.code !== '23505') throw error;
}

export interface FinalResult {
  error?: 'lessons_missing' | 'no_questions';
  missing?: number;
  score?: number; total?: number; passed?: boolean; pass_percent?: number;
  missed_lesson_ids?: string[];
  certificate?: { recipient_name: string; issued_at: string } | null;
}

export async function submitFinal(programId: string, answers: Record<string, number>): Promise<FinalResult> {
  const { data, error } = await supabase.rpc('submit_final_assessment', { _program_id: programId, _answers: answers });
  if (error) throw error;
  return data as FinalResult;
}

export async function getMyCertificate(userId: string, programId: string) {
  const { data, error } = await supabase.from('learning_certificates').select('*').eq('user_id', userId).eq('program_id', programId).maybeSingle();
  if (error) throw error;
  return data;
}

// ---------- Admin ----------

export async function updateProgram(id: string, patch: TablesUpdate<'learning_programs'>) {
  const { error } = await supabase.from('learning_programs').update(patch).eq('id', id);
  if (error) throw error;
}
export async function saveChapter(row: TablesInsert<'learning_chapters'>) {
  const { error } = await supabase.from('learning_chapters').upsert(row);
  if (error) throw error;
}
export async function saveLesson(row: TablesInsert<'learning_lessons'>) {
  const { error } = await supabase.from('learning_lessons').upsert(row);
  if (error) throw error;
}
export async function deleteLesson(id: string) {
  const { error } = await supabase.from('learning_lessons').delete().eq('id', id);
  if (error) throw error;
}
export async function saveQuestion(row: TablesInsert<'learning_questions'>) {
  const { error } = await supabase.from('learning_questions').upsert(row);
  if (error) throw error;
}
export async function deleteQuestion(id: string) {
  const { error } = await supabase.from('learning_questions').delete().eq('id', id);
  if (error) throw error;
}
