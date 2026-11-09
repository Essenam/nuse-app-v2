import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { PlayCircle, CheckCircle2, ArrowLeft, Volume2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { cn } from '@/lib/utils';
import { getLessonProgress, saveLessonProgress } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { playQuizAudio, stopQuizAudio } from '@/lib/quizAudio';
import { getAudioGuideEnabled, getAudioGuideLanguage } from '@/lib/voiceSettings';

interface Lesson {
  id: string;
  titleKey: string;
  descKey: string;
  duration: string;
  category: 'money' | 'saving' | 'health';
  videoUrl?: string;
  quiz: { questionKey: string; optionKeys: string[]; correct: number }[];
}

const lessons: Lesson[] = [
  { id: '1', category: 'money', titleKey: 'lesson1Title', descKey: 'lesson1Desc', duration: '16 s', videoUrl: '/videos/lesson-1.mp4', quiz: [
    { questionKey: 'q1_1', optionKeys: ['q1_1a','q1_1b','q1_1c','q1_1d'], correct: 1 },
    { questionKey: 'q1_2', optionKeys: ['q1_2a','q1_2b','q1_2c','q1_2d'], correct: 1 },
    { questionKey: 'q1_3', optionKeys: ['q1_3a','q1_3b','q1_3c','q1_3d'], correct: 2 },
  ]},
  { id: '2', category: 'money', titleKey: 'lesson2Title', descKey: 'lesson2Desc', duration: '16 s', videoUrl: '/videos/lesson-2.mp4', quiz: [
    { questionKey: 'q2_1', optionKeys: ['q2_1a','q2_1b','q2_1c','q2_1d'], correct: 1 },
    { questionKey: 'q2_2', optionKeys: ['q2_2a','q2_2b','q2_2c','q2_2d'], correct: 0 },
    { questionKey: 'q2_3', optionKeys: ['q2_3a','q2_3b','q2_3c','q2_3d'], correct: 1 },
  ]},
  { id: '3', category: 'money', titleKey: 'lesson3Title', descKey: 'lesson3Desc', duration: '16 s', videoUrl: '/videos/lesson-3.mp4', quiz: [
    { questionKey: 'q3_1', optionKeys: ['q3_1a','q3_1b','q3_1c','q3_1d'], correct: 2 },
    { questionKey: 'q3_2', optionKeys: ['q3_2a','q3_2b','q3_2c','q3_2d'], correct: 0 },
    { questionKey: 'q3_3', optionKeys: ['q3_3a','q3_3b','q3_3c','q3_3d'], correct: 1 },
  ]},
  { id: '4', category: 'saving', titleKey: 'lesson4Title', descKey: 'lesson4Desc', duration: '16 s', videoUrl: '/videos/lesson-4.mp4', quiz: [
    { questionKey: 'q4_1', optionKeys: ['q4_1a','q4_1b','q4_1c','q4_1d'], correct: 1 },
    { questionKey: 'q4_2', optionKeys: ['q4_2a','q4_2b','q4_2c','q4_2d'], correct: 1 },
    { questionKey: 'q4_3', optionKeys: ['q4_3a','q4_3b','q4_3c','q4_3d'], correct: 0 },
  ]},
  { id: '5', category: 'saving', titleKey: 'lesson5Title', descKey: 'lesson5Desc', duration: '16 s', videoUrl: '/videos/lesson-5.mp4', quiz: [
    { questionKey: 'q5_1', optionKeys: ['q5_1a','q5_1b','q5_1c','q5_1d'], correct: 1 },
    { questionKey: 'q5_2', optionKeys: ['q5_2a','q5_2b','q5_2c','q5_2d'], correct: 1 },
    { questionKey: 'q5_3', optionKeys: ['q5_3a','q5_3b','q5_3c','q5_3d'], correct: 2 },
  ]},
  { id: '6', category: 'saving', titleKey: 'lesson6Title', descKey: 'lesson6Desc', duration: '16 s', videoUrl: '/videos/lesson-6.mp4', quiz: [
    { questionKey: 'q6_1', optionKeys: ['q6_1a','q6_1b','q6_1c','q6_1d'], correct: 1 },
    { questionKey: 'q6_2', optionKeys: ['q6_2a','q6_2b','q6_2c','q6_2d'], correct: 1 },
    { questionKey: 'q6_3', optionKeys: ['q6_3a','q6_3b','q6_3c','q6_3d'], correct: 1 },
  ]},
  // Health resilience lessons (no video yet — shows "coming soon")
  { id: '7', category: 'health', titleKey: 'lesson7Title', descKey: 'lesson7Desc', duration: '🩺', quiz: [
    { questionKey: 'q7_1', optionKeys: ['q7_1a','q7_1b','q7_1c','q7_1d'], correct: 1 },
    { questionKey: 'q7_2', optionKeys: ['q7_2a','q7_2b','q7_2c','q7_2d'], correct: 0 },
  ]},
  { id: '8', category: 'health', titleKey: 'lesson8Title', descKey: 'lesson8Desc', duration: '🩺', quiz: [
    { questionKey: 'q8_1', optionKeys: ['q8_1a','q8_1b','q8_1c','q8_1d'], correct: 2 },
    { questionKey: 'q8_2', optionKeys: ['q8_2a','q8_2b','q8_2c','q8_2d'], correct: 0 },
  ]},
  { id: '9', category: 'health', titleKey: 'lesson9Title', descKey: 'lesson9Desc', duration: '🩺', quiz: [
    { questionKey: 'q9_1', optionKeys: ['q9_1a','q9_1b','q9_1c','q9_1d'], correct: 1 },
    { questionKey: 'q9_2', optionKeys: ['q9_2a','q9_2b','q9_2c','q9_2d'], correct: 1 },
  ]},
];

export default function Learn() {
  const { language } = useLanguage();
  const audioLang: 'fr' | 'en' = language as 'fr' | 'en';
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [cat, setCat] = useState<Lesson['category']>('money');

  // Video language: Ewe if user has Ewe audio guide enabled, otherwise display language.
  const resolveVideoLang = useCallback((): 'fr' | 'ew' | 'en' => {
    if (getAudioGuideEnabled(user?.id) && getAudioGuideLanguage(user?.id) === 'ewe') return 'ew';
    return audioLang;
  }, [audioLang, user?.id]);

  const [videoLang, setVideoLang] = useState<'fr' | 'ew' | 'en'>(resolveVideoLang);
  const [quizMode, setQuizMode] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  // Keep video language in sync with display language and audio guide setting.
  useEffect(() => { setVideoLang(resolveVideoLang()); }, [resolveVideoLang]);

  const { data: progress = [] } = useQuery({
    queryKey: ['lessonProgress', user?.id],
    queryFn: () => getLessonProgress(user!.id),
    enabled: !!user,
  });

  const completedCount = progress.filter(p => p.completed).length;

  const handleAnswer = (idx: number) => {
    if (selectedAnswer !== null || !activeLesson || !user) return;
    setSelectedAnswer(idx);
    const correct = activeLesson.quiz[quizIndex].correct;
    if (idx === correct) setQuizScore(s => s + 1);

    setTimeout(() => {
      if (quizIndex < activeLesson.quiz.length - 1) {
        setQuizIndex(quizIndex + 1);
        setSelectedAnswer(null);
      } else {
        setQuizDone(true);
        const finalScore = quizScore + (idx === correct ? 1 : 0);
        saveLessonProgress(user.id, activeLesson.id, true, finalScore).then(() =>
          queryClient.invalidateQueries({ queryKey: ['lessonProgress'] })
        );
      }
    }, 1000);
  };

  const backToList = () => {
    setActiveLesson(null); setQuizMode(false); setQuizIndex(0); setQuizScore(0); setSelectedAnswer(null); setQuizDone(false);
  };

  useEffect(() => {
    if (activeLesson && quizDone && quizScore === activeLesson.quiz.length) {
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ['#d4a017', '#c45a3a', '#fef3c7'] });
    }
  }, [quizDone, activeLesson, quizScore]);

  // Auto-play question audio whenever a new quiz question is shown.
  useEffect(() => {
    if (activeLesson && quizMode && !quizDone) {
      const q = activeLesson.quiz[quizIndex];
      playQuizAudio(audioLang, q.questionKey, t(q.questionKey));
    }
    return () => stopQuizAudio();
  }, [activeLesson, quizMode, quizIndex, quizDone, audioLang]);

  if (activeLesson && quizDone) {
    const total = activeLesson.quiz.length;
    const isPerfect = quizScore === total;
    return (
      <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto text-center">
        <div className="mt-12">
          <p className="text-5xl mb-4">{isPerfect ? '🎉' : '👏'}</p>
          <h2 className="text-2xl font-bold mb-2">{isPerfect ? t('perfectScore') : t('wellDone')}</h2>
          <p className="text-lg text-muted-foreground mb-6">{quizScore}/{total} {t('correct')}</p>
          <Button onClick={backToList} className="h-12 px-8">{t('lessons')}</Button>
        </div>
      </div>
    );
  }

  if (activeLesson && quizMode) {
    const q = activeLesson.quiz[quizIndex];
    return (
      <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto">
        <button onClick={backToList} className="flex items-center gap-1 text-muted-foreground mb-4 min-h-[44px]"><ArrowLeft className="w-5 h-5" /> {t('lessons')}</button>
        <p className="text-sm text-muted-foreground mb-2">{t('quiz')} {quizIndex + 1}/{activeLesson.quiz.length}</p>
        <div className="flex items-start gap-2 mb-4">
          <h2 className="text-lg font-bold flex-1">{t(q.questionKey)}</h2>
          <button
            type="button"
            onClick={() => playQuizAudio(audioLang, q.questionKey, t(q.questionKey))}
            aria-label={t('ariaListen')}
            className="shrink-0 w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-4">
          {q.optionKeys.map((optKey, i) => {
            let state = '';
            if (selectedAnswer !== null) {
              if (i === q.correct) state = 'bg-success/10 border-success';
              else if (i === selectedAnswer) state = 'bg-destructive/10 border-destructive';
            }
            const letter = String.fromCharCode(65 + i); // A, B, C, D
            return (
              <div
                key={i}
                className={cn(
                  'rounded-xl border-2 p-3 transition-colors',
                  state || 'border-border bg-card'
                )}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                    {letter}
                  </div>
                  <p className="flex-1 text-base leading-snug pt-1">{t(optKey)}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playQuizAudio(audioLang, optKey, t(optKey));
                    }}
                    aria-label={t('listen')}
                    className="shrink-0 w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleAnswer(i)}
                  disabled={selectedAnswer !== null}
                  className="w-full flex items-center justify-center h-12 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-semibold disabled:opacity-60"
                >
                  {t('choose')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeLesson) {
    const baseUrl = activeLesson.videoUrl;
    const videoSrc = baseUrl
      ? videoLang === 'fr'
        ? baseUrl
        : baseUrl.replace(/\.mp4$/, `-${videoLang}.mp4`)
      : undefined;
    return (
      <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto">
        <button onClick={backToList} className="flex items-center gap-1 text-muted-foreground mb-4 min-h-[44px]"><ArrowLeft className="w-5 h-5" /> {t('lessons')}</button>
        <div className="flex items-start gap-2 mb-2">
          <h2 className="text-xl font-bold flex-1">{t(activeLesson.titleKey)}</h2>
          <button type="button" onClick={() => playQuizAudio(audioLang, activeLesson.descKey, `${t(activeLesson.titleKey)}. ${t(activeLesson.descKey)}`)}
            aria-label={t('listen')} className="shrink-0 w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Volume2 className="w-5 h-5" />
          </button>
        </div>
        <p className="text-muted-foreground mb-4">{t(activeLesson.descKey)}</p>


        <div className="bg-muted rounded-lg aspect-video flex items-center justify-center mb-6">
          {videoSrc ? (
            <video key={videoSrc} src={videoSrc} controls className="w-full h-full rounded-lg" />
          ) : (
            <div className="text-center text-muted-foreground"><PlayCircle className="w-12 h-12 mx-auto mb-2" /><p className="text-sm">{t('videoComingSoon')}</p></div>
          )}
        </div>
        <Button onClick={() => setQuizMode(true)} className="w-full h-12 text-base font-semibold">{t('startQuiz')}</Button>
      </div>
    );
  }

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-1">{t('lessons')}</h1>
      <p className="text-sm text-muted-foreground mb-2">{completedCount}/{lessons.length} {t('completed')}</p>
      <Progress value={(completedCount / lessons.length) * 100} className="h-2 mb-4" />
      <div className="flex gap-2 overflow-x-auto pb-2 mb-2 -mx-1 px-1">
        {(['money', 'saving', 'health'] as const).map(c => (
          <button key={c} type="button" onClick={() => setCat(c)}
            className={cn('shrink-0 min-h-11 px-4 rounded-full border-2 text-sm font-semibold', cat === c ? 'border-primary bg-primary/10 text-primary' : 'border-border')}>
            {c === 'money' ? '💰' : c === 'saving' ? '🎯' : '❤️'} {t(`learnCat_${c}`)}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {lessons.filter(l => l.category === cat).map(lesson => {
          const done = progress.find(p => p.lesson_id === lesson.id)?.completed;
          return (
            <Card key={lesson.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveLesson(lesson)}>
              <CardContent className="py-4 px-3.5 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${done ? 'bg-success/10' : 'bg-primary/10'}`}>
                  {done ? <CheckCircle2 className="w-5 h-5 text-success" /> : <PlayCircle className="w-5 h-5 text-primary" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{t(lesson.titleKey)}</p>
                  <p className="text-xs text-muted-foreground leading-snug line-clamp-2">{t(lesson.descKey)}</p>
                </div>
                <span className="text-[11px] text-muted-foreground whitespace-nowrap">{lesson.duration}</span>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
