

type ToastFn = ReturnType<typeof useToast>['toast'];

import { Card, CardContent } from '@/components/ui/card';

import { getAllLessonProgress } from '@/lib/api';

import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function ContentTab() {
  const { data: lessonProgress = [] } = useQuery({ queryKey: ['admin-lesson-progress'], queryFn: getAllLessonProgress });

  const lessonStats = lessonProgress.reduce((acc, lp) => {
    if (!acc[lp.lesson_id]) acc[lp.lesson_id] = { completed: 0, total: 0, totalScore: 0 };
    acc[lp.lesson_id].total++;
    if (lp.completed) acc[lp.lesson_id].completed++;
    acc[lp.lesson_id].totalScore += lp.quiz_score || 0;
    return acc;
  }, {} as Record<string, { completed: number; total: number; totalScore: number }>);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Lesson Completion Stats</h3>
          {Object.keys(lessonStats).length === 0 ? (
            <p className="text-sm text-muted-foreground">No lesson data yet</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(lessonStats).map(([lessonId, stats]) => (
                <div key={lessonId} className="flex justify-between items-center">
                  <span className="text-sm font-medium">Lesson {lessonId}</span>
                  <div className="text-xs text-muted-foreground">
                    {stats.completed}/{stats.total} completed · Avg score: {stats.total > 0 ? Math.round(stats.totalScore / stats.total) : 0}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
