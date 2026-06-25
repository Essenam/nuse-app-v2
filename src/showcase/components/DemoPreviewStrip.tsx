import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useShowcaseLang } from '../i18n';

export default function DemoPreviewStrip({ scope }: { scope: 'partner' | 'entrepreneur' }) {
  const [open, setOpen] = useState(true);
  const { tr } = useShowcaseLang();
  if (!open) return null;
  const msg =
    scope === 'partner'
      ? tr(
          'Investor preview - portfolio data and some interactions are illustrative. Items marked “Coming soon” or “In development” will be live in the production release.',
          'Aperçu investisseur — les données et certaines interactions sont illustratives. Les éléments « Bientôt » ou « En développement » seront actifs à la mise en production.',
        )
      : tr(
          'Investor preview - this entrepreneur view uses sample data. Items marked “Coming soon” will be live in the production release.',
          'Aperçu investisseur — cette vue entrepreneure utilise des données fictives. Les éléments « Bientôt » seront actifs à la mise en production.',
        );
  return (
    <div
      className="flex items-center gap-3 px-4 lg:px-8 py-2 text-xs border-b"
      style={{ background: 'hsl(35 80% 94%)', borderColor: 'var(--sc-line)', color: 'hsl(35 92% 25%)' }}
    >
      <Sparkles size={13} />
      <span className="flex-1">{msg}</span>
      <button onClick={() => setOpen(false)} aria-label={tr('Dismiss', 'Fermer')} className="opacity-70 hover:opacity-100">
        <X size={13} />
      </button>
    </div>
  );
}
