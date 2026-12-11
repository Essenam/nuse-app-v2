// Français / English choice. Shown once: at sign-up, or on the welcome screen
// of the first sign-in for accounts created by the team. Changeable later in "Vous".
import { useLanguage } from '@/lib/useLanguage';
import { setLanguage } from '@/lib/i18n';

export default function LangToggle({ onPick }: { onPick?: () => void }) {
  const { language, changeLanguage } = useLanguage();
  return (
    <div className="flex items-center gap-1 bg-muted rounded-full p-1" role="group" aria-label="Langue / Language">
      {(['fr', 'en'] as const).map(l => (
        <button
          key={l}
          type="button"
          onClick={() => { setLanguage(l); changeLanguage(l); onPick?.(); }}
          aria-pressed={language === l}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
            language === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {l === 'fr' ? 'Français' : 'English'}
        </button>
      ))}
    </div>
  );
}
