import { errorMessage } from '@/lib/errors';
// Apprendre / Learn: one scrollable path
// Program → Chapters → Lessons → Milestones → Final test → Certificate.
// Content comes from the database (managed in Admin → Apprendre).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import {
  ArrowLeft, Award, CheckCircle2, Circle, Clock, Download, Flag, Headphones, Lock, PlayCircle, Search, Trophy, Video, Volume2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { getLessonProgress, completeLesson } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { playQuizAudio, stopQuizAudio } from '@/lib/quizAudio';
import { getAudioGuideEnabled, getAudioGuideLanguage } from '@/lib/voiceSettings';
import {
  loadProgramTree, pick, pickArr, lessonState, nextLesson, chapterComplete, requiredRemaining, finalQuestions,
  flatLessons, minCorrectToPass, markLessonStarted, submitFinal, getMyCertificate,
  type Lesson, type Question, type Lang, type FinalResult, type LessonState,
} from '@/lib/learningApi';
import { loadWithReload } from '@/lib/lazyPage';
import type { downloadCertificate as DownloadCertificate } from '@/lib/certificatePdf';

// The PDF tools load only when a certificate is downloaded (audit H5).
const downloadCertificate: typeof DownloadCertificate = async (...args) =>
  (await loadWithReload(() => import('@/lib/certificatePdf'))).downloadCertificate(...args);

type FullLesson = Lesson & { questions: Question[] };
type View = { kind: 'path' } | { kind: 'lesson'; lesson: FullLesson } | { kind: 'quiz'; lesson: FullLesson } | { kind: 'final' };

const PAGE = 'pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-2 max-w-lg mx-auto';
const celebrate = () => confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ['#d4a017', '#c45a3a', '#fef3c7'] });

function Listen({ lang, audioKey, text, className }: { lang: Lang; audioKey: string; text: string; className?: string }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); playQuizAudio(lang, audioKey, text); }} aria-label={t('ariaListen')}
      className={cn('shrink-0 w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20', className)}>
      <Volume2 className="w-5 h-5" />
    </button>
  );
}

function StateBadge({ state }: { state: LessonState }) {
  const style = state === 'done' ? 'bg-success/10 text-success' : state === 'started' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground';
  return <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap', style)}>{t(`lpState_${state}`)}</span>;
}

export default function Learn() {
  const { language } = useLanguage();
  const lang = language as Lang;
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [view, setView] = useState<View>({ kind: 'path' });
  const [search, setSearch] = useState('');

  const { data: tree, isLoading } = useQuery({ queryKey: ['learningTree'], queryFn: () => loadProgramTree(), enabled: !!user });
  const { data: progress = [] } = useQuery({ queryKey: ['lessonProgress', user?.id], queryFn: () => getLessonProgress(user!.id), enabled: !!user });
  const { data: cert } = useQuery({
    queryKey: ['certificate', user?.id, tree?.program.id],
    queryFn: () => getMyCertificate(user!.id, tree!.program.id), enabled: !!user && !!tree,
  });
  const refreshProgress = () => qc.invalidateQueries({ queryKey: ['lessonProgress'] });

  const openLesson = (lesson: FullLesson) => {
    setView({ kind: 'lesson', lesson });
    if (user) markLessonStarted(user.id, lesson.lesson_key, progress).then(refreshProgress).catch(() => {});
    window.scrollTo(0, 0);
  };
  const back = () => { stopQuizAudio(); setView({ kind: 'path' }); window.scrollTo(0, 0); };

  if (isLoading) return <div className={PAGE}><p className="text-muted-foreground flex items-center gap-2"><Clock className="w-4 h-4" /> …</p></div>;
  if (!tree) return <div className={PAGE}><h1 className="text-xl font-bold mb-2">{t('lpTitle')}</h1><p className="text-muted-foreground">{t('lpEmpty')}</p></div>;

  if (view.kind === 'lesson') return <LessonScreen lesson={view.lesson} lang={lang} userId={user?.id} onBack={back} onQuiz={() => setView({ kind: 'quiz', lesson: view.lesson })} />;

  if (view.kind === 'quiz') {
    const lesson = view.lesson;
    return (
      <QuizRunner key={lesson.id} questions={lesson.questions} lang={lang} onBack={back}
        onFinish={async (answers) => {
          if (user) { await completeLesson(lesson.lesson_key, answers); refreshProgress(); }
        }}
        result={(score, total) => (
          <ResultCard emoji={score === total ? '🎉' : '👏'} title={score === total ? t('perfectScore') : t('wellDone')}
            sub={`${score}/${total} ${t('correct')}`} onBack={back} celebrateOnShow={score === total} />
        )}
      />
    );
  }

  if (view.kind === 'final') {
    return (
      <FinalTest programId={tree.program.id} questions={finalQuestions(tree)} passPercent={tree.program.pass_percent} lang={lang} onBack={back}
        lessonsById={Object.fromEntries(flatLessons(tree).map(l => [l.id, l]))} onOpenLesson={openLesson}
        onDownload={(c) => downloadCertificate(tree.program, c.recipient_name || profile?.name || '', c.issued_at, lang)}
        onDone={() => qc.invalidateQueries({ queryKey: ['certificate'] })}
      />
    );
  }

  // ---------- Path ----------
  const all = flatLessons(tree);
  const doneCount = all.filter(l => lessonState(l.lesson_key, progress) === 'done').length;
  const next = nextLesson(tree, progress);
  const remaining = requiredRemaining(tree, progress);
  const finals = finalQuestions(tree);
  const q = search.trim().toLowerCase();
  const matches = (l: FullLesson) => !q || pick(l, 'title', lang).toLowerCase().includes(q) || pick(l, 'desc', lang).toLowerCase().includes(q);

  return (
    <div className={cn(PAGE, 'space-y-5')}>
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">{t('lpTitle')}</p>
        <div className="flex items-start gap-2">
          <h1 className="text-2xl font-bold leading-tight flex-1">{pick(tree.program, 'title', lang)}</h1>
          <Listen lang={lang} audioKey={`program_${tree.program.slug}`} text={`${pick(tree.program, 'title', lang)}. ${pick(tree.program, 'intro', lang)}`} />
        </div>
        {pick(tree.program, 'intro', lang) && <p className="text-muted-foreground">{pick(tree.program, 'intro', lang)}</p>}
        <p className="text-sm font-medium pt-1">{t('lpProgress', { done: doneCount, total: all.length })}</p>
        <Progress value={all.length ? (doneCount / all.length) * 100 : 0} className="h-3" />
      </header>

      {next && (
        <button onClick={() => openLesson(next)} className="w-full text-left rounded-2xl border-2 border-primary bg-primary/10 p-4 flex items-center gap-3 active:scale-[0.99] transition">
          <PlayCircle className="w-10 h-10 text-primary shrink-0" />
          <span className="flex-1 min-w-0">
            <span className="block text-xs font-semibold text-primary uppercase tracking-wide">{t('lpNext')}</span>
            <span className="block font-bold text-lg leading-tight">{pick(next, 'title', lang)}</span>
          </span>
          <span className="text-sm font-semibold text-primary">{lessonState(next.lesson_key, progress) === 'started' ? t('lpContinue') : t('lpStart')}</span>
        </button>
      )}

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('lpSearch')} className="h-12 pl-9" aria-label={t('lpSearch')} />
      </div>

      {tree.chapters.map((ch, i) => {
        const lessons = ch.lessons.filter(matches);
        if (q && lessons.length === 0) return null;
        const complete = chapterComplete(ch, progress);
        return (
          <section key={ch.id} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className={cn('w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0', complete ? 'bg-success text-success-foreground' : 'bg-secondary/15 text-secondary')}>{i + 1}</span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{t('lpChapter', { n: i + 1 })}</p>
                <h2 className="font-bold text-lg leading-tight">{pick(ch, 'title', lang)}</h2>
              </div>
            </div>
            <div className="space-y-2 border-l-2 border-border ml-4 pl-4">
              {lessons.map(l => {
                const st = lessonState(l.lesson_key, progress);
                const hasVideo = !!l.video_url;
                return (
                  <button key={l.id} onClick={() => openLesson(l)}
                    className={cn('w-full text-left rounded-xl border-2 bg-card p-3 min-h-[72px] flex items-center gap-3 active:scale-[0.99] transition',
                      next?.id === l.id ? 'border-primary' : 'border-border')}>
                    <span className={cn('w-10 h-10 rounded-full flex items-center justify-center shrink-0', st === 'done' ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary')}>
                      {st === 'done' ? <CheckCircle2 className="w-5 h-5" /> : st === 'started' ? <PlayCircle className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold leading-snug">{pick(l, 'title', lang)}</span>
                      <span className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        {hasVideo ? <Video className="w-3.5 h-3.5" /> : <Headphones className="w-3.5 h-3.5" />}
                        {t(hasVideo ? 'lpFormat_video' : 'lpFormat_audio')}
                        {hasVideo && l.video_langs.includes('ew') && <span>· {t('lpEwe')}</span>}
                      </span>
                    </span>
                    <StateBadge state={st} />
                  </button>
                );
              })}
              {!q && (
                <div className={cn('rounded-xl p-3 flex items-center gap-3 text-sm', complete ? 'bg-success/10 border border-success/30' : 'bg-muted/60 text-muted-foreground')}>
                  {complete ? <Trophy className="w-6 h-6 text-success shrink-0" /> : <Flag className="w-5 h-5 shrink-0" />}
                  <span className="flex-1 font-medium">{complete ? pick(ch, 'milestone', lang) : t('lpMilestoneLocked')}</span>
                </div>
              )}
            </div>
          </section>
        );
      })}
      {q && tree.chapters.every(ch => ch.lessons.filter(matches).length === 0) && <p className="text-muted-foreground">{t('lpNoMatch')}</p>}

      {!q && (
        <>
          <Card className={cn('border-2', remaining.length === 0 ? 'border-primary' : 'border-dashed')}>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2">
                {remaining.length === 0 ? <Award className="w-6 h-6 text-primary" /> : <Lock className="w-5 h-5 text-muted-foreground" />}
                <h2 className="font-bold text-lg">{t('lpFinalTitle')}</h2>
              </div>
              {remaining.length > 0
                ? <p className="text-sm text-muted-foreground">{t('lpFinalLocked', { n: remaining.length })}</p>
                : finals.length === 0
                  ? <p className="text-sm text-muted-foreground">{t('lpNoQuestions')}</p>
                  : <>
                      <p className="text-sm">{t('lpFinalReady', { n: finals.length, min: minCorrectToPass(finals.length, tree.program.pass_percent) })}</p>
                      <Button className="w-full h-12 text-base" onClick={() => { setView({ kind: 'final' }); window.scrollTo(0, 0); }}>{cert ? t('lpFinalRetry') : t('lpFinalStart')}</Button>
                    </>}
            </CardContent>
          </Card>

          <Card className={cn('border-2', cert ? 'border-success bg-success/5' : 'border-dashed')}>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2">
                {cert ? <Trophy className="w-6 h-6 text-success" /> : <Lock className="w-5 h-5 text-muted-foreground" />}
                <h2 className="font-bold text-lg">{t('lpCertTitle')}</h2>
              </div>
              <p className="text-sm text-muted-foreground">{cert ? t('lpCertReady') : t('lpCertLocked')}</p>
              {cert && (
                <Button className="w-full h-12 gap-2 text-base" onClick={() => downloadCertificate(tree.program, cert.recipient_name || profile?.name || '', cert.issued_at, lang)}>
                  <Download className="w-5 h-5" /> {t('lpCertDownload')}
                </Button>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

// ---------- Lesson ----------

function LessonScreen({ lesson, lang, userId, onBack, onQuiz }: { lesson: FullLesson; lang: Lang; userId?: string; onBack: () => void; onQuiz: () => void }) {
  const langs = useMemo(() => lesson.video_langs.length ? lesson.video_langs : ['fr'], [lesson.video_langs]);
  const preferred = useCallback((): string => {
    if (getAudioGuideEnabled(userId) && getAudioGuideLanguage(userId) === 'ewe' && langs.includes('ew')) return 'ew';
    if (langs.includes(lang)) return lang;
    return langs.includes('fr') ? 'fr' : langs[0];
  }, [userId, lang, langs]);
  const [videoLang, setVideoLang] = useState(preferred);
  useEffect(() => setVideoLang(preferred()), [preferred]);
  const src = lesson.video_url ? (videoLang === 'fr' ? lesson.video_url : lesson.video_url.replace(/\.mp4$/, `-${videoLang}.mp4`)) : undefined;
  const title = pick(lesson, 'title', lang), desc = pick(lesson, 'desc', lang);
  const langLabel = (l: string) => (l === 'ew' ? t('lpEwe') : l.toUpperCase());

  return (
    <div className={PAGE}>
      <button onClick={onBack} className="flex items-center gap-1 text-muted-foreground mb-4 min-h-[44px]"><ArrowLeft className="w-5 h-5" /> {t('lpBack')}</button>
      <div className="flex items-start gap-2 mb-2">
        <h2 className="text-xl font-bold flex-1">{title}</h2>
        <Listen lang={lang} audioKey={`lesson${lesson.lesson_key}Desc`} text={`${title}. ${desc}`} />
      </div>
      {desc && <p className="text-muted-foreground mb-4">{desc}</p>}
      {src ? (
        <>
          {langs.length > 1 && (
            <div className="flex gap-2 mb-2">
              {langs.map(l => (
                <button key={l} onClick={() => setVideoLang(l)} className={cn('min-h-10 px-3 rounded-full border-2 text-sm font-semibold', videoLang === l ? 'border-primary bg-primary/10 text-primary' : 'border-border')}>{langLabel(l)}</button>
              ))}
            </div>
          )}
          <div className="bg-muted rounded-lg aspect-video mb-6"><video key={src} src={src} controls className="w-full h-full rounded-lg" /></div>
        </>
      ) : (
        <button onClick={() => playQuizAudio(lang, `lesson${lesson.lesson_key}Desc`, `${title}. ${desc}`)}
          className="w-full bg-muted rounded-lg py-8 flex flex-col items-center justify-center gap-2 mb-6 text-muted-foreground">
          <Headphones className="w-12 h-12 text-primary" /><span className="text-sm font-medium">{t('lpNoMedia')}</span>
        </button>
      )}
      {lesson.questions.length > 0 && <Button onClick={onQuiz} className="w-full h-12 text-base font-semibold">{t('lpLessonQuiz')}</Button>}
    </div>
  );
}

// ---------- Quiz (used for lessons and the final test) ----------

function QuizRunner({ questions, lang, onBack, onFinish, result }: {
  questions: Question[]; lang: Lang; onBack: () => void;
  onFinish: (answers: Record<string, number>, score: number) => Promise<void> | void;
  result: (score: number, total: number) => JSX.Element;
}) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const q = questions[i];
  const score = useMemo(() => questions.filter(x => answers[x.id] === x.correct_index).length, [answers, questions]);

  useEffect(() => {
    if (q && !done) playQuizAudio(lang, q.audio_key ?? q.id, pick(q, 'question', lang));
    return () => stopQuizAudio();
  }, [q, done, lang]);

  if (done) return result(score, questions.length);
  if (!q) return null;

  const choose = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    const nextAnswers = { ...answers, [q.id]: idx };
    setAnswers(nextAnswers);
    setTimeout(async () => {
      if (i < questions.length - 1) { setI(i + 1); setSelected(null); }
      else {
        const s = questions.filter(x => nextAnswers[x.id] === x.correct_index).length;
        await onFinish(nextAnswers, s);
        setDone(true);
      }
    }, 1000);
  };
  const options = pickArr(q, 'options', lang);
  const optKey = (k: number) => (q.audio_key ? `${q.audio_key}${String.fromCharCode(97 + k)}` : `${q.id}_${k}`);

  return (
    <div className={PAGE}>
      <button onClick={onBack} className="flex items-center gap-1 text-muted-foreground mb-4 min-h-[44px]"><ArrowLeft className="w-5 h-5" /> {t('lpBack')}</button>
      <p className="text-sm text-muted-foreground mb-1">{t('lpQuestion', { i: i + 1, n: questions.length })}</p>
      <Progress value={(i / questions.length) * 100} className="h-2 mb-3" />
      <div className="flex items-start gap-2 mb-4">
        <h2 className="text-lg font-bold flex-1">{pick(q, 'question', lang)}</h2>
        <Listen lang={lang} audioKey={q.audio_key ?? q.id} text={pick(q, 'question', lang)} />
      </div>
      <div className="space-y-4">
        {options.map((opt, k) => {
          let state = '';
          if (selected !== null) {
            if (k === q.correct_index) state = 'bg-success/10 border-success';
            else if (k === selected) state = 'bg-destructive/10 border-destructive';
          }
          return (
            <div key={k} className={cn('rounded-xl border-2 p-3 transition-colors', state || 'border-border bg-card')}>
              <div className="flex items-start gap-3 mb-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">{String.fromCharCode(65 + k)}</div>
                <p className="flex-1 text-base leading-snug pt-1">{opt}</p>
                <Listen lang={lang} audioKey={optKey(k)} text={opt} className="w-10 h-10" />
              </div>
              <button type="button" onClick={() => choose(k)} disabled={selected !== null}
                className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-semibold disabled:opacity-60">{t('choose')}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ResultCard({ emoji, title, sub, onBack, celebrateOnShow, children }: { emoji: string; title: string; sub: string; onBack: () => void; celebrateOnShow?: boolean; children?: React.ReactNode }) {
  useEffect(() => { if (celebrateOnShow) celebrate(); }, [celebrateOnShow]);
  return (
    <div className={cn(PAGE, 'text-center')}>
      <div className="mt-10 space-y-4">
        <p className="text-5xl">{emoji}</p>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-lg text-muted-foreground">{sub}</p>
        {children}
        <Button variant="outline" onClick={onBack} className="h-12 px-8">{t('lpBack')}</Button>
      </div>
    </div>
  );
}

// ---------- Final test ----------

function FinalTest({ programId, questions, passPercent, lang, onBack, lessonsById, onOpenLesson, onDownload, onDone }: {
  programId: string; questions: Question[]; passPercent: number; lang: Lang; onBack: () => void;
  lessonsById: Record<string, FullLesson>; onOpenLesson: (l: FullLesson) => void;
  onDownload: (c: { recipient_name: string; issued_at: string }) => void; onDone: () => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [res, setRes] = useState<FinalResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const min = minCorrectToPass(questions.length, passPercent);

  return (
    <QuizRunner key={attempt} questions={questions} lang={lang} onBack={onBack}
      onFinish={async (answers) => {
        try { const r = await submitFinal(programId, answers); setRes(r); setErr(null); onDone(); }
        catch (e: unknown) { setErr(errorMessage(e) ?? t('genericError')); }
      }}
      result={() => {
        if (err || !res) return <ResultCard emoji="⚠️" title={t('genericError')} sub={err ?? ''} onBack={onBack} />;
        if (res.error === 'lessons_missing') return <ResultCard emoji="📚" title={t('lpFailed')} sub={t('lpLessonsMissing')} onBack={onBack} />;
        if (res.error === 'no_questions') return <ResultCard emoji="⏳" title={t('lpFailed')} sub={t('lpNoQuestions')} onBack={onBack} />;
        if (res.passed) {
          return (
            <ResultCard emoji="🏆" title={t('lpPassed')} sub={t('lpPassedSub', { score: res.score!, total: res.total! })} onBack={onBack} celebrateOnShow>
              {res.certificate && (
                <Button className="h-12 px-6 gap-2 text-base" onClick={() => onDownload(res.certificate!)}><Download className="w-5 h-5" /> {t('lpCertDownload')}</Button>
              )}
            </ResultCard>
          );
        }
        const missed = (res.missed_lesson_ids ?? []).map(id => lessonsById[id]).filter(Boolean);
        return (
          <ResultCard emoji="💪" title={t('lpFailed')} sub={t('lpFailedSub', { score: res.score!, total: res.total!, min })} onBack={onBack}>
            <div className="space-y-2 text-left">
              {missed.map(l => (
                <button key={l.id} onClick={() => onOpenLesson(l)} className="w-full rounded-xl border-2 border-border bg-card p-3 min-h-14 flex items-center gap-3">
                  <PlayCircle className="w-6 h-6 text-primary shrink-0" /><span className="font-semibold">{pick(l, 'title', lang)}</span>
                </button>
              ))}
            </div>
            <Button className="h-12 px-8 text-base" onClick={() => { setRes(null); setAttempt(a => a + 1); }}>{t('lpFinalRetry')}</Button>
          </ResultCard>
        );
      }}
    />
  );
}
