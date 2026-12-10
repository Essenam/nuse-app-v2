// Admin → Apprendre: edit the program, chapters, lessons, questions,
// pass mark and certificate wording. Nothing here is hard-coded in the app.
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { errorMessage, type ToastFn } from '@/lib/errors';
import {
  loadProgramTree, updateProgram, saveChapter, saveLesson, deleteLesson, saveQuestion, deleteQuestion, finalQuestions, pick,
  type Program, type Chapter, type Lesson, type Question, type Lang,
} from '@/lib/learningApi';

type Toast = ToastFn;
const F = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div><p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>{children}</div>
);

export default function LearnAdminTab({ toast }: { toast: Toast }) {
  const { language } = useLanguage();
  const lang = language as Lang;
  const qc = useQueryClient();
  const { data: tree, refetch } = useQuery({ queryKey: ['learningTreeAdmin'], queryFn: () => loadProgramTree({ includePlanned: true }) });
  const refresh = () => { refetch(); qc.invalidateQueries({ queryKey: ['learningTree'] }); };
  const fail = (e: unknown) => toast({ title: errorMessage(e) === 'source_required' ? t('laSourceRequired') : errorMessage(e, t('genericError')), variant: 'destructive' });
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); toast({ title: '✓' }); refresh(); } catch (e) { fail(e); } };

  if (!tree) return <p className="text-muted-foreground p-4">…</p>;

  const swap = <T extends { id: string; sort_order: number },>(rows: T[], i: number, j: number, save: (r: T) => Promise<void>) => {
    if (j < 0 || j >= rows.length) return;
    run(async () => { await save({ ...rows[i], sort_order: rows[j].sort_order }); await save({ ...rows[j], sort_order: rows[i].sort_order }); });
  };
  const strip = <T extends { lessons?: unknown; questions?: unknown },>(r: T) => { const { lessons, questions, ...rest } = r; return rest; };

  return (
    <div className="space-y-4 max-w-3xl">
      <ProgramForm program={tree.program} onSave={(p) => run(() => updateProgram(tree.program.id, p))} />
      <p className="text-sm text-muted-foreground">{t('laFinalCount', { n: finalQuestions({ ...tree, chapters: tree.chapters }).length })}</p>

      <h3 className="font-bold text-lg">{t('laChapters')}</h3>
      {tree.chapters.map((ch, ci) => (
        <Card key={ch.id}><CardContent className="pt-4 space-y-3">
          <ChapterForm chapter={ch} index={ci}
            onSave={(c) => run(() => saveChapter(c))}
            onUp={() => swap<Chapter>(tree.chapters.map(row => strip(row)), ci, ci - 1, saveChapter)}
            onDown={() => swap<Chapter>(tree.chapters.map(row => strip(row)), ci, ci + 1, saveChapter)} />
          <div className="space-y-2 border-l-2 border-border pl-3">
            {ch.lessons.map((l, li) => (
              <LessonEditor key={l.id} lesson={l} chapters={tree.chapters} lang={lang}
                onSave={(row) => run(() => saveLesson(row))}
                onDelete={() => confirm(t('laDelete') + ' ?') && run(() => deleteLesson(l.id))}
                onUp={() => swap<Lesson>(ch.lessons.map(row => strip(row)), li, li - 1, saveLesson)}
                onDown={() => swap<Lesson>(ch.lessons.map(row => strip(row)), li, li + 1, saveLesson)}
                onSaveQuestion={(q) => run(() => saveQuestion(q))}
                onDeleteQuestion={(id) => run(() => deleteQuestion(id))} />
            ))}
            <Button variant="outline" className="gap-1" onClick={() => run(() => saveLesson({
              chapter_id: ch.id, sort_order: (ch.lessons.at(-1)?.sort_order ?? 0) + 1,
              title_fr: t('laNewLesson'), title_en: 'New lesson', status: 'planned',
            }))}><Plus className="w-4 h-4" /> {t('laAddLesson')}</Button>
          </div>
        </CardContent></Card>
      ))}
      <Button variant="outline" className="gap-1" onClick={() => run(() => saveChapter({
        program_id: tree.program.id, sort_order: (tree.chapters.at(-1)?.sort_order ?? 0) + 1, title_fr: t('laNewChapter'), title_en: 'New chapter',
      }))}><Plus className="w-4 h-4" /> {t('laAddChapter')}</Button>
    </div>
  );
}

function ProgramForm({ program, onSave }: { program: Program; onSave: (p: Partial<Program>) => void }) {
  const [p, setP] = useState(program);
  useEffect(() => setP(program), [program]);
  const set = (k: keyof Program) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setP({ ...p, [k]: e.target.value });
  return (
    <Card><CardContent className="pt-4 space-y-3">
      <h3 className="font-bold text-lg">{t('laProgram')}</h3>
      <div className="grid sm:grid-cols-2 gap-3">
        <F label={t('laTitleFr')}><Input value={p.title_fr} onChange={set('title_fr')} /></F>
        <F label={t('laTitleEn')}><Input value={p.title_en} onChange={set('title_en')} /></F>
        <F label={t('laIntroFr')}><Textarea value={p.intro_fr ?? ''} onChange={set('intro_fr')} /></F>
        <F label={t('laIntroEn')}><Textarea value={p.intro_en ?? ''} onChange={set('intro_en')} /></F>
        <F label={`${t('laCertTitle')} (FR)`}><Input value={p.certificate_title_fr} onChange={set('certificate_title_fr')} /></F>
        <F label={`${t('laCertTitle')} (EN)`}><Input value={p.certificate_title_en} onChange={set('certificate_title_en')} /></F>
        <F label={`${t('laCertKicker')} (FR)`}><Input value={p.certificate_kicker_fr} onChange={set('certificate_kicker_fr')} /></F>
        <F label={`${t('laCertKicker')} (EN)`}><Input value={p.certificate_kicker_en} onChange={set('certificate_kicker_en')} /></F>
        <F label={`${t('laCertAwarded')} (FR)`}><Input value={p.certificate_awarded_fr} onChange={set('certificate_awarded_fr')} /></F>
        <F label={`${t('laCertAwarded')} (EN)`}><Input value={p.certificate_awarded_en} onChange={set('certificate_awarded_en')} /></F>
        <F label={`${t('laCertBody')} (FR)`}><Textarea value={p.certificate_body_fr} onChange={set('certificate_body_fr')} /></F>
        <F label={`${t('laCertBody')} (EN)`}><Textarea value={p.certificate_body_en} onChange={set('certificate_body_en')} /></F>
        <F label={`${t('laCertClosing')} (FR)`}><Input value={p.certificate_closing_fr} onChange={set('certificate_closing_fr')} /></F>
        <F label={`${t('laCertClosing')} (EN)`}><Input value={p.certificate_closing_en} onChange={set('certificate_closing_en')} /></F>
        <F label={`${t('laLevelName')} (FR)`}><Input value={p.level_name_fr} onChange={set('level_name_fr')} /></F>
        <F label={`${t('laLevelName')} (EN)`}><Input value={p.level_name_en} onChange={set('level_name_en')} /></F>
        <F label={t('laLevelNumber')}><Input type="number" min={1} max={99} value={p.level_number} onChange={e => setP({ ...p, level_number: Number(e.target.value) })} /></F>
        <F label={`${t('laCertNote')} (FR)`}><Textarea value={p.certificate_note_fr} onChange={set('certificate_note_fr')} /></F>
        <F label={`${t('laCertNote')} (EN)`}><Textarea value={p.certificate_note_en} onChange={set('certificate_note_en')} /></F>
        <F label={t('laPass')}><Input type="number" min={1} max={100} value={p.pass_percent} onChange={e => setP({ ...p, pass_percent: Number(e.target.value) })} /></F>
      </div>
      <Button onClick={() => {
        const { id, created_at, updated_at, ...rest } = p;
        onSave({ ...rest, pass_percent: Math.min(100, Math.max(1, Math.round(p.pass_percent) || 70)), level_number: Math.min(99, Math.max(1, Math.round(p.level_number) || 1)) });
      }}>{t('save')}</Button>
    </CardContent></Card>
  );
}

function ChapterForm({ chapter, index, onSave, onUp, onDown }: { chapter: Chapter & { lessons?: unknown }; index: number; onSave: (c: Chapter) => void; onUp: () => void; onDown: () => void }) {
  const [c, setC] = useState<Chapter>(() => { const { lessons, ...rest } = chapter; return rest; });
  useEffect(() => { const { lessons, ...rest } = chapter; setC(rest); }, [chapter]);
  const set = (k: keyof Chapter) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value });
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="font-bold">{t('lpChapter', { n: index + 1 })}</span>
        <div className="ml-auto flex gap-1">
          <Button size="icon" variant="ghost" aria-label={t('laUp')} onClick={onUp}><ArrowUp className="w-4 h-4" /></Button>
          <Button size="icon" variant="ghost" aria-label={t('laDown')} onClick={onDown}><ArrowDown className="w-4 h-4" /></Button>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-2">
        <F label={t('laTitleFr')}><Input value={c.title_fr} onChange={set('title_fr')} /></F>
        <F label={t('laTitleEn')}><Input value={c.title_en} onChange={set('title_en')} /></F>
        <F label={t('laMilestoneFr')}><Input value={c.milestone_fr ?? ''} onChange={set('milestone_fr')} /></F>
        <F label={t('laMilestoneEn')}><Input value={c.milestone_en ?? ''} onChange={set('milestone_en')} /></F>
      </div>
      <Button size="sm" onClick={() => onSave(c)}>{t('save')}</Button>
    </div>
  );
}

function LessonEditor({ lesson, chapters, lang, onSave, onDelete, onUp, onDown, onSaveQuestion, onDeleteQuestion }: {
  lesson: Lesson & { questions: Question[] }; chapters: Chapter[]; lang: Lang;
  onSave: (l: Lesson) => void; onDelete: () => void; onUp: () => void; onDown: () => void;
  onSaveQuestion: (q: Partial<Question> & { lesson_id: string; question_fr: string; question_en: string; options_fr: string[]; options_en: string[] }) => void;
  onDeleteQuestion: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [l, setL] = useState<Lesson>(() => { const { questions, ...rest } = lesson; return rest; });
  useEffect(() => { const { questions, ...rest } = lesson; setL(rest); }, [lesson]);
  const set = (k: keyof Lesson) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setL({ ...l, [k]: e.target.value || null });
  const sourceMissing = l.factual && (!l.source_url || !l.reviewed_at);
  const toggleLang = (code: string) => setL({ ...l, video_langs: l.video_langs.includes(code) ? l.video_langs.filter(x => x !== code) : [...l.video_langs, code] });

  return (
    <div className="rounded-lg border p-3 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-semibold flex-1 min-w-[10rem]">{pick(lesson, 'title', lang)}</span>
        <span className={cn('text-xs px-2 py-0.5 rounded-full', lesson.status === 'published' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground')}>{t(`laStatus_${lesson.status}`)}</span>
        {lesson.factual && (!lesson.source_url || !lesson.reviewed_at) && <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{t('laSourceMissing')}</span>}
        <Button size="icon" variant="ghost" aria-label={t('laUp')} onClick={onUp}><ArrowUp className="w-4 h-4" /></Button>
        <Button size="icon" variant="ghost" aria-label={t('laDown')} onClick={onDown}><ArrowDown className="w-4 h-4" /></Button>
        <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>{open ? t('laClose') : t('laEdit')}</Button>
      </div>
      {open && (
        <div className="space-y-3 pt-2">
          <div className="grid sm:grid-cols-2 gap-2">
            <F label={t('laTitleFr')}><Input value={l.title_fr} onChange={set('title_fr')} /></F>
            <F label={t('laTitleEn')}><Input value={l.title_en} onChange={set('title_en')} /></F>
            <F label={t('laDescFr')}><Textarea value={l.desc_fr ?? ''} onChange={set('desc_fr')} /></F>
            <F label={t('laDescEn')}><Textarea value={l.desc_en ?? ''} onChange={set('desc_en')} /></F>
            <F label={t('laVideo')}><Input value={l.video_url ?? ''} onChange={set('video_url')} placeholder="/videos/lesson-1.mp4" /></F>
            <F label={t('laVideoLangs')}>
              <div className="flex gap-2">{['fr', 'en', 'ew'].map(c => (
                <button key={c} type="button" onClick={() => toggleLang(c)} className={cn('px-3 h-9 rounded-full border-2 text-sm', l.video_langs.includes(c) ? 'border-primary bg-primary/10' : 'border-border')}>{c === 'ew' ? t('lpEwe') : c.toUpperCase()}</button>
              ))}</div>
            </F>
            <F label="Statut / Status">
              <div className="flex gap-2">{(['published', 'planned'] as const).map(s => (
                <button key={s} type="button" onClick={() => setL({ ...l, status: s })} className={cn('px-3 h-9 rounded-full border-2 text-sm', l.status === s ? 'border-primary bg-primary/10' : 'border-border')}>{t(`laStatus_${s}`)}</button>
              ))}</div>
            </F>
            <F label={t('lpChapter', { n: '' }).trim()}>
              <select className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={l.chapter_id} onChange={e => setL({ ...l, chapter_id: e.target.value })}>
                {chapters.map((c, i) => <option key={c.id} value={c.id}>{i + 1}. {pick(c, 'title', lang)}</option>)}
              </select>
            </F>
          </div>
          <label className="flex items-center justify-between"><span className="text-sm">{t('laRequired')}</span><Switch checked={l.required} onCheckedChange={v => setL({ ...l, required: v })} /></label>
          <label className="flex items-center justify-between"><span className="text-sm">{t('laFactual')}</span><Switch checked={l.factual} onCheckedChange={v => setL({ ...l, factual: v })} /></label>
          {l.factual && (
            <div className="grid sm:grid-cols-2 gap-2">
              <F label={t('laSource')}><Input value={l.source_url ?? ''} onChange={set('source_url')} placeholder="https://" /></F>
              <F label={t('laReviewed')}><Input type="date" value={l.reviewed_at ?? ''} onChange={set('reviewed_at')} /></F>
            </div>
          )}
          {sourceMissing && l.status === 'published' && <p className="text-sm text-destructive">{t('laSourceRequired')}</p>}
          <div className="flex gap-2">
            <Button onClick={() => onSave(l)}>{t('save')}</Button>
            <Button variant="ghost" className="text-destructive gap-1" onClick={onDelete}><Trash2 className="w-4 h-4" /> {t('laDelete')}</Button>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <p className="font-semibold text-sm">{t('laQuestions')}</p>
            {lesson.questions.map(q => <QuestionEditor key={q.id} q={q} onSave={onSaveQuestion} onDelete={() => onDeleteQuestion(q.id)} />)}
            <Button size="sm" variant="outline" className="gap-1" onClick={() => onSaveQuestion({
              lesson_id: lesson.id, sort_order: (lesson.questions.at(-1)?.sort_order ?? 0) + 1,
              question_fr: '?', question_en: '?', options_fr: ['A', 'B'], options_en: ['A', 'B'], correct_index: 0,
            })}><Plus className="w-4 h-4" /> {t('laAddQuestion')}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function QuestionEditor({ q, onSave, onDelete }: { q: Question; onSave: (q: Partial<Question> & Pick<Question, 'lesson_id' | 'question_fr' | 'question_en' | 'options_fr' | 'options_en'>) => void; onDelete: () => void }) {
  const [d, setD] = useState({ ...q, optsFr: q.options_fr.join('\n'), optsEn: q.options_en.join('\n') });
  useEffect(() => setD({ ...q, optsFr: q.options_fr.join('\n'), optsEn: q.options_en.join('\n') }), [q]);
  const fr = d.optsFr.split('\n').map(s => s.trim()).filter(Boolean);
  const en = d.optsEn.split('\n').map(s => s.trim()).filter(Boolean);
  const mismatch = fr.length !== en.length || fr.length < 2;
  return (
    <div className="rounded-md bg-muted/40 p-2 space-y-2">
      <div className="grid sm:grid-cols-2 gap-2">
        <F label={t('laQFr')}><Input value={d.question_fr} onChange={e => setD({ ...d, question_fr: e.target.value })} /></F>
        <F label={t('laQEn')}><Input value={d.question_en} onChange={e => setD({ ...d, question_en: e.target.value })} /></F>
        <F label={t('laOptsFr')}><Textarea rows={4} value={d.optsFr} onChange={e => setD({ ...d, optsFr: e.target.value })} /></F>
        <F label={t('laOptsEn')}><Textarea rows={4} value={d.optsEn} onChange={e => setD({ ...d, optsEn: e.target.value })} /></F>
      </div>
      <F label={t('laCorrect')}>
        <div className="flex gap-2">{fr.map((_, i) => (
          <button key={i} type="button" onClick={() => setD({ ...d, correct_index: i })} className={cn('w-9 h-9 rounded-full border-2 font-bold', d.correct_index === i ? 'border-success bg-success/10' : 'border-border')}>{String.fromCharCode(65 + i)}</button>
        ))}</div>
      </F>
      <label className="flex items-center justify-between"><span className="text-sm">{t('laInFinal')}</span><Switch checked={d.in_final} onCheckedChange={v => setD({ ...d, in_final: v })} /></label>
      <F label={t('laAudioKey')}><Input value={d.audio_key ?? ''} onChange={e => setD({ ...d, audio_key: e.target.value || null })} /></F>
      {mismatch && <p className="text-xs text-destructive">{t('laOptsMismatch')}</p>}
      <div className="flex gap-2">
        <Button size="sm" disabled={mismatch} onClick={() => {
          const { optsFr, optsEn, created_at, updated_at, ...rest } = d;
          onSave({ ...rest, options_fr: fr, options_en: en, correct_index: Math.min(d.correct_index, fr.length - 1) });
        }}>{t('save')}</Button>
        <Button size="sm" variant="ghost" className="text-destructive" onClick={onDelete}><Trash2 className="w-4 h-4" /></Button>
      </div>
    </div>
  );
}
