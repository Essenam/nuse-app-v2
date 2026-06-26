import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Play, Clock, BookOpen, ChevronRight, X } from 'lucide-react';
import { getProLessons, type ProLesson } from '@/lib/proApi';
import { useAuth } from '@/hooks/useAuth';

function VideoModal({ lesson, lang, onClose }: { lesson: ProLesson; lang: 'fr' | 'en'; onClose: () => void }) {
  const title = lang === 'fr' ? lesson.title_fr : lesson.title_en;
  const desc  = lang === 'fr' ? lesson.description_fr : lesson.description_en;
  const isEmbed = lesson.video_url?.includes('youtube') || lesson.video_url?.includes('vimeo') || lesson.video_url?.includes('youtu.be');

  // Convert YouTube watch URLs to embed format
  const embedUrl = lesson.video_url?.replace('watch?v=', 'embed/')
    .replace('youtu.be/', 'youtube.com/embed/') ?? '';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-card rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {lesson.video_url ? (
          isEmbed ? (
            <div className="aspect-video w-full">
              <iframe
                src={embedUrl}
                className="w-full h-full"
                allow="autoplay; fullscreen"
                allowFullScreen
                title={title}
              />
            </div>
          ) : (
            <div className="aspect-video w-full bg-black">
              <video src={lesson.video_url} controls autoPlay className="w-full h-full" />
            </div>
          )
        ) : (
          <div className="aspect-video w-full bg-muted flex items-center justify-center">
            <p className="text-muted-foreground text-sm">Vidéo non disponible</p>
          </div>
        )}
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-bold text-lg">{title}</h2>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0">
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{desc}</p>
        </div>
      </div>
    </div>
  );
}

export default function ProLearn() {
  const { profile } = useAuth();
  const lang: 'fr' | 'en' = (profile?.language === 'en' ? 'en' : 'fr');
  const [active, setActive] = useState<ProLesson | null>(null);

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['pro-lessons'],
    queryFn: getProLessons,
    staleTime: 5 * 60_000,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  if (lessons.length === 0) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Leçons Pro</h1>
          <p className="text-sm text-muted-foreground">Contenu personnalisé pour votre entreprise</p>
        </div>
        <Card>
          <CardContent className="pt-8 pb-8 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="text-sm font-medium">Leçons bientôt disponibles</p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              Votre conseiller est en train de préparer du contenu spécialement pour vous.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Leçons Pro</h1>
        <p className="text-sm text-muted-foreground">{lessons.length} leçon{lessons.length > 1 ? 's' : ''} disponible{lessons.length > 1 ? 's' : ''}</p>
      </div>

      <div className="space-y-3">
        {lessons.map((lesson, idx) => {
          const title = lang === 'fr' ? lesson.title_fr : lesson.title_en;
          const desc  = lang === 'fr' ? lesson.description_fr : lesson.description_en;
          return (
            <Card
              key={lesson.id}
              className="cursor-pointer hover:bg-accent/40 transition-colors"
              onClick={() => setActive(lesson)}
            >
              <CardContent className="py-3 px-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 relative">
                  <span className="text-primary font-bold text-sm">{idx + 1}</span>
                  {lesson.video_url && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                      <Play className="w-2.5 h-2.5 text-primary-foreground fill-current" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{desc}</p>
                  {lesson.duration_label && (
                    <div className="flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground">{lesson.duration_label}</span>
                    </div>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {active && (
        <VideoModal lesson={active} lang={lang} onClose={() => setActive(null)} />
      )}
    </div>
  );
}
