// Shown for the short moment a page is being loaded (see src/lib/lazyPage.ts).
import Brand from '@/components/Brand';
import { getLanguage } from '@/lib/i18n';

export default function PageLoading({ full = false }: { full?: boolean }) {
  const label = getLanguage() === 'fr' ? 'Chargement…' : 'Loading…';
  if (full) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center" role="status" aria-live="polite">
        <div className="text-center">
          <Brand size="md" showWordmark />
          <p className="text-muted-foreground mt-3">{label}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center py-24" role="status" aria-live="polite">
      <span className="h-8 w-8 rounded-full border-4 border-primary/20 border-t-primary animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
