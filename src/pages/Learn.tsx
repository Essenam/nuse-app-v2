import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlayCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { getLessonProgress, saveLessonProgress } from '@/lib/storage';
import { t } from '@/lib/i18n';

interface Lesson {
  id: string;
  title: string;
  description: string;
  duration: string;
  videoUrl?: string;
  quiz: { question: string; options: string[]; correct: number }[];
}

const lessons: Lesson[] = [
  {
    id: '1', title: 'Why Track Your Money?', description: 'Learn why knowing your numbers matters.', duration: '3 min',
    quiz: [
      { question: 'Why is tracking money important?', options: ['To impress friends', 'To know your profit', 'To spend more', 'To avoid work'], correct: 1 },
      { question: 'What is profit?', options: ['Total sales', 'Income minus expenses', 'Money in the bank', 'Daily revenue'], correct: 1 },
      { question: 'How often should you track?', options: ['Once a year', 'Every month', 'Every day', 'Never'], correct: 2 },
    ],
  },
  {
    id: '2', title: 'Separating Business & Personal', description: 'Keep business money separate from personal.', duration: '4 min',
    quiz: [
      { question: 'Should you mix personal and business money?', options: ['Yes', 'No', 'Sometimes', 'Only on weekends'], correct: 1 },
      { question: 'What helps separate money?', options: ['Two accounts', 'Spending more', 'Ignoring it', 'Borrowing'], correct: 0 },
      { question: 'Why separate business money?', options: ['To look professional', 'To know true profit', 'To hide money', 'No reason'], correct: 1 },
    ],
  },
  {
    id: '3', title: 'Understanding Profit Margins', description: 'Learn what profit margin means for your business.', duration: '5 min',
    quiz: [
      { question: 'What is a good profit margin?', options: ['0%', '10%', '50% or more', 'Any negative number'], correct: 2 },
      { question: 'How to improve profit margin?', options: ['Increase prices or reduce costs', 'Ignore expenses', 'Borrow more', 'Stop selling'], correct: 0 },
      { question: 'Profit margin is calculated as...', options: ['Income + Expenses', '(Profit / Income) × 100', 'Expenses / Income', 'Random guess'], correct: 1 },
    ],
  },
  {
    id: '4', title: 'Saving for Your Business', description: 'How to set aside money for growth.', duration: '3 min',
    quiz: [
      { question: 'How much should you save from profit?', options: ['Nothing', '10-20%', '100%', 'Only leftover'], correct: 1 },
      { question: 'Where should savings go?', options: ['Under the mattress', 'A separate savings account', 'Spend it all', 'Give to friends'], correct: 1 },
      { question: 'Savings help with...', options: ['Emergencies and growth', 'Nothing', 'More debt', 'Less income'], correct: 0 },
    ],
  },
  {
    id: '5', title: 'Getting Access to Loans', description: 'How financial history helps you borrow.', duration: '4 min',
    quiz: [
      { question: 'What do lenders look at?', options: ['Your clothes', 'Financial history', 'Social media', 'Nothing'], correct: 1 },
      { question: 'How does NUSE help with loans?', options: ['It gives free money', 'It builds financial history', 'It hides your data', 'It does nothing'], correct: 1 },
      { question: 'After how many days of tracking can you access loans?', options: ['7 days', '30 days', '90 days', '365 days'], correct: 2 },
    ],
  },
  {
    id: '6', title: 'Pricing Your Products', description: 'Set prices that cover costs and make profit.', duration: '5 min',
    quiz: [
      { question: 'Price should cover...', options: ['Only materials', 'Materials + labor + profit', 'Whatever you feel like', 'Nothing'], correct: 1 },
      { question: 'What if your price is too low?', options: ['More customers always', 'You lose money', 'Nothing happens', 'You get famous'], correct: 1 },
      { question: 'How to know the right price?', options: ['Copy competitors', 'Calculate your costs and add profit', 'Guess randomly', 'Ask your children'], correct: 1 },
    ],
  },
];

export default function Learn() {
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [quizMode, setQuizMode] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const progress = getLessonProgress();

  const completedCount = progress.filter(p => p.completed).length;

  const handleAnswer = (idx: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(idx);
    const correct = activeLesson!.quiz[quizIndex].correct;
    if (idx === correct) setQuizScore(s => s + 1);

    setTimeout(() => {
      if (quizIndex < activeLesson!.quiz.length - 1) {
        setQuizIndex(quizIndex + 1);
        setSelectedAnswer(null);
      } else {
        setQuizDone(true);
        saveLessonProgress({
          lessonId: activeLesson!.id,
          completed: true,
          quizScore: quizScore + (idx === correct ? 1 : 0),
        });
      }
    }, 1000);
  };

  const backToList = () => {
    setActiveLesson(null);
    setQuizMode(false);
    setQuizIndex(0);
    setQuizScore(0);
    setSelectedAnswer(null);
    setQuizDone(false);
  };

  // Quiz results screen
  if (activeLesson && quizDone) {
    const total = activeLesson.quiz.length;
    const perfect = quizScore === total;
    return (
      <div className="pb-20 px-4 pt-4 max-w-lg mx-auto text-center">
        <div className="mt-12">
          <p className="text-5xl mb-4">{perfect ? '🎉' : '👏'}</p>
          <h2 className="text-2xl font-bold mb-2">{perfect ? 'Perfect!' : 'Well done!'}</h2>
          <p className="text-lg text-muted-foreground mb-6">{quizScore}/{total} correct</p>
          <Button onClick={backToList} className="h-12 px-8">{t('lessons')}</Button>
        </div>
      </div>
    );
  }

  // Quiz screen
  if (activeLesson && quizMode) {
    const q = activeLesson.quiz[quizIndex];
    return (
      <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
        <button onClick={backToList} className="flex items-center gap-1 text-muted-foreground mb-4 min-h-[44px]">
          <ArrowLeft className="w-5 h-5" /> {t('lessons')}
        </button>
        <p className="text-sm text-muted-foreground mb-2">{t('quiz')} {quizIndex + 1}/{activeLesson.quiz.length}</p>
        <h2 className="text-lg font-bold mb-4">{q.question}</h2>
        <div className="space-y-3">
          {q.options.map((opt, i) => {
            let bg = '';
            if (selectedAnswer !== null) {
              if (i === q.correct) bg = 'bg-success/20 border-success';
              else if (i === selectedAnswer) bg = 'bg-destructive/20 border-destructive';
            }
            return (
              <button
                key={i}
                onClick={() => handleAnswer(i)}
                className={`w-full text-left p-4 rounded-lg border min-h-[48px] transition-colors ${bg || 'hover:bg-accent'}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Lesson detail / video screen
  if (activeLesson) {
    return (
      <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
        <button onClick={backToList} className="flex items-center gap-1 text-muted-foreground mb-4 min-h-[44px]">
          <ArrowLeft className="w-5 h-5" /> {t('lessons')}
        </button>
        <h2 className="text-xl font-bold mb-2">{activeLesson.title}</h2>
        <p className="text-muted-foreground mb-4">{activeLesson.description}</p>

        <div className="bg-muted rounded-lg aspect-video flex items-center justify-center mb-6">
          {activeLesson.videoUrl ? (
            <video src={activeLesson.videoUrl} controls className="w-full h-full rounded-lg" />
          ) : (
            <div className="text-center text-muted-foreground">
              <PlayCircle className="w-12 h-12 mx-auto mb-2" />
              <p className="text-sm">Video coming soon</p>
            </div>
          )}
        </div>

        <Button
          onClick={() => setQuizMode(true)}
          className="w-full h-12 text-base font-semibold"
        >
          Start {t('quiz')}
        </Button>
      </div>
    );
  }

  // Lesson list
  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-1">{t('lessons')}</h1>
      <p className="text-sm text-muted-foreground mb-4">{completedCount}/{lessons.length} completed</p>

      <div className="space-y-3">
        {lessons.map(lesson => {
          const done = progress.find(p => p.lessonId === lesson.id)?.completed;
          return (
            <Card key={lesson.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveLesson(lesson)}>
              <CardContent className="py-4 px-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  done ? 'bg-success/10' : 'bg-primary/10'
                }`}>
                  {done
                    ? <CheckCircle2 className="w-5 h-5 text-success" />
                    : <PlayCircle className="w-5 h-5 text-primary" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{lesson.title}</p>
                  <p className="text-xs text-muted-foreground">{lesson.description}</p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{lesson.duration}</span>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
