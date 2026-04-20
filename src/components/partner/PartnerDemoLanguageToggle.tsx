// Small EN / FR pill for switching the demo language. Wired to the existing LanguageContext
// (which already persists to localStorage). Defaults aren't enforced here — Demo route picks FR
// the first time a session lands without a saved preference.

import { useLanguage } from '@/lib/LanguageContext';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function PartnerDemoLanguageToggle({ className }: { className?: string }) {
  const { language, changeLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t('pd_lang_toggle_aria')}
      className={cn(
        'inline-flex items-center rounded-full bg-card border border-border p-0.5 text-xs font-semibold shadow-sm',
        className,
      )}
    >
      {(['fr', 'en'] as const).map((lng) => (
        <button
          key={lng}
          type="button"
          onClick={() => changeLanguage(lng)}
          className={cn(
            'px-2.5 py-1 rounded-full transition-colors',
            language === lng ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {lng.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
