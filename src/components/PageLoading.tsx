// Shown for the short moment a page is being loaded (see src/lib/lazyPage.ts).
// « Le point qui danse »: the pink dot of the Nuse logo hops; nothing to read but a short line.
import { useEffect, useState } from 'react';
import { getLanguage } from '@/lib/i18n';

const LINES = {
  fr: ['On prépare ta boutique…', 'On compte tes ventes…', 'Encore un petit instant…', 'Ton cahier arrive…'],
  en: ['Getting your shop ready…', 'Counting your sales…', 'Just a moment…', 'Your notebook is coming…'],
};

function HoppingLogo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" style={{ overflow: 'visible' }}>
      <ellipse className="nuse-hop-shadow" cx="92" cy="40" rx="11" ry="3" fill="#3D1A52" />
      <rect x="56" y="48" width="9" height="62" rx="2" fill="#D4958A" />
      <path d="M30 98V34l52 62V40" fill="none" stroke="#3D1A52" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="nuse-hop-dot" cx="92" cy="26" r="12" fill="#D4958A" />
    </svg>
  );
}

export default function PageLoading({ full = false }: { full?: boolean }) {
  const lines = LINES[getLanguage()] ?? LINES.fr;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!full) return;
    const id = setInterval(() => setI(n => (n + 1) % lines.length), 2200);
    return () => clearInterval(id);
  }, [full, lines.length]);

  if (full) {
    return (
      <div className="min-h-dvh bg-background flex flex-col items-center justify-center text-primary text-center px-6" role="status" aria-live="polite">
        <HoppingLogo size={120} />
        <p className="text-2xl font-extrabold mt-1">Nuse</p>
        <p className="mt-5 min-h-[3em] text-[17px] font-semibold">{lines[i]}</p>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center py-24" role="status" aria-live="polite">
      <HoppingLogo size={64} />
      <span className="sr-only">{lines[0]}</span>
    </div>
  );
}
