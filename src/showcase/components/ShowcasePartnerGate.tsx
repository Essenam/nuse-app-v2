// Lightweight "prepared for [Partner]" gate for the public /showcase/* URLs.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShieldCheck } from 'lucide-react';
import { useShowcaseLang } from '../i18n';

function useForParam(): string | null {
  const { search } = useLocation();
  return useMemo(() => {
    const raw = new URLSearchParams(search).get('for');
    if (!raw) return null;
    const trimmed = raw.trim().slice(0, 80);
    return trimmed.length ? trimmed : null;
  }, [search]);
}

function useStickyForParam(partner: string | null) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!partner) return;
    const params = new URLSearchParams(search);
    if (params.get('for')) return;
    params.set('for', partner);
    navigate({ pathname, search: `?${params.toString()}` }, { replace: true });
  }, [partner, pathname, search, navigate]);
}

function Watermark({ partner }: { partner: string }) {
  const { tr, lang } = useShowcaseLang();
  const today = new Date().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB');
  const text = tr(`Prepared for ${partner} • ${today} • CONFIDENTIAL`, `Préparé pour ${partner} • ${today} • CONFIDENTIEL`);
  const row = Array.from({ length: 6 }, () => text).join('   ·   ');
  const rows = Array.from({ length: 30 }, (_, i) => i);
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[9998] overflow-hidden select-none"
      style={{ transform: 'rotate(-22deg) scale(1.4)', transformOrigin: 'center' }}
    >
      {rows.map((i) => (
        <div
          key={i}
          className="whitespace-nowrap text-foreground/[0.06] font-semibold tracking-wider"
          style={{ fontSize: '14px', lineHeight: '60px' }}
        >
          {row}
        </div>
      ))}
    </div>
  );
}

function PreparedForBadge({ partner }: { partner: string }) {
  const { tr } = useShowcaseLang();
  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none">
      <div className="bg-card/90 backdrop-blur border border-border rounded-full px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm">
        {tr('Prepared for', 'Préparé pour')} <span className="text-foreground font-semibold">{partner}</span> · {tr('Confidential', 'Confidentiel')}
      </div>
    </div>
  );
}

function NdaSplash({ partner, onAccept }: { partner: string; onAccept: () => void }) {
  const { tr } = useShowcaseLang();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 space-y-4">
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-primary" />
            </div>
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold">{tr('Confidential Partner Preview', 'Aperçu partenaire confidentiel')}</h1>
            <p className="text-sm text-muted-foreground">
              {tr('Prepared for', 'Préparé pour')} <span className="font-semibold text-foreground">{partner}</span>
            </p>
          </div>

          <div className="text-sm text-muted-foreground space-y-2 bg-muted/40 rounded-lg p-3 max-h-56 overflow-y-auto">
            <p>{tr('By proceeding, you acknowledge that:', 'En continuant, vous reconnaissez que :')}</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{tr(
                'This preview is shared in confidence and contains proprietary product, design, and business information about NUSE.',
                'Cet aperçu est partagé en confidence et contient des informations propriétaires sur le produit, le design et l’activité de NUSE.',
              )}</li>
              <li>{tr(
                'You will not reproduce, redistribute, or share access to this preview without written consent.',
                'Vous ne reproduirez, ne redistribuerez, ni ne partagerez l’accès à cet aperçu sans accord écrit.',
              )}</li>
              <li>{tr(
                'All data shown is illustrative — no real entrepreneur data is exposed.',
                'Toutes les données affichées sont illustratives — aucune donnée réelle d’entrepreneure n’est exposée.',
              )}</li>
              <li>{tr(
                'Any screenshot is watermarked and traceable to this invitation.',
                'Toute capture d’écran est marquée et traçable à cette invitation.',
              )}</li>
            </ul>
          </div>

          <Button onClick={onAccept} className="w-full h-11">
            {tr('I understand — show me the preview', 'J’ai compris — afficher l’aperçu')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ShowcasePartnerGate({ children }: { children: ReactNode }) {
  const partner = useForParam();
  useStickyForParam(partner);

  const storageKey = partner ? `nuse_showcase_nda_${partner.toLowerCase()}` : null;
  const [accepted, setAccepted] = useState<boolean>(() => {
    if (!storageKey) return true;
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem(storageKey) === '1';
  });

  useEffect(() => {
    if (!storageKey) { setAccepted(true); return; }
    setAccepted(sessionStorage.getItem(storageKey) === '1');
  }, [storageKey]);

  if (!partner) return <>{children}</>;

  if (!accepted) {
    return (
      <NdaSplash
        partner={partner}
        onAccept={() => {
          if (storageKey) sessionStorage.setItem(storageKey, '1');
          setAccepted(true);
        }}
      />
    );
  }

  return (
    <>
      <PreparedForBadge partner={partner} />
      <Watermark partner={partner} />
      {children}
    </>
  );
}
