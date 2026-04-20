// Bilingual NDA gate for the partner demo. Persists acceptance in sessionStorage so MFIs don't
// re-accept on every nav within the demo. Uses a `?for=` query param to personalize the org name
// being asked to type — falls back to a generic "Partenaire MFI" / "MFI Partner" placeholder.

import { useState, useEffect, type ReactNode } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShieldCheck } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import PartnerDemoLanguageToggle from './PartnerDemoLanguageToggle';

const NDA_KEY = 'nuse_partner_demo_nda_v1';
const LANG_DEFAULT_KEY = 'nuse_partner_demo_lang_defaulted_v1';

export default function PartnerDemoNdaGate({ children }: { children: ReactNode }) {
  const [params] = useSearchParams();
  const location = useLocation();
  const { language, changeLanguage } = useLanguage();
  // When no `?for=` is provided, accept any non-empty org name the visitor types.
  const customPartner = params.get('for')?.trim();
  const partnerName = customPartner || t('pd_default_partner');
  const [accepted, setAccepted] = useState<boolean>(() =>
    typeof window !== 'undefined' && sessionStorage.getItem(NDA_KEY) === 'true',
  );
  const [typed, setTyped] = useState('');

  // Default to French the first time a visitor lands on the partner demo (Togo MFIs).
  // Only flips once per session — after that, the user's choice is respected.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem(LANG_DEFAULT_KEY)) return;
    sessionStorage.setItem(LANG_DEFAULT_KEY, '1');
    if (language !== 'fr') changeLanguage('fr');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-evaluate placeholder copy when language flips before acceptance.
  useEffect(() => {
    // no-op: re-render is enough to refresh placeholder via t()
  }, [language, location.pathname]);


  if (accepted) return <>{children}</>;

  // Accent + case insensitive comparison so "FUCEC togo" matches "FUCEC-Togo" etc.
  const norm = (s: string) =>
    s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  // If a `?for=` was supplied, require it to match. Otherwise any non-empty name unlocks the demo.
  const matches = customPartner
    ? typed.length > 1 && norm(typed) === norm(customPartner)
    : typed.trim().length > 1;

  const handleAccept = () => {
    sessionStorage.setItem(NDA_KEY, 'true');
    setAccepted(true);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 space-y-4">
          <div className="flex justify-end">
            <PartnerDemoLanguageToggle />
          </div>

          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-primary" />
            </div>
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold">{t('pd_nda_title')}</h1>
            <p className="text-sm text-muted-foreground">{t('pd_nda_subtitle', { name: partnerName })}</p>
          </div>

          <div className="text-sm text-muted-foreground space-y-2 bg-muted/40 rounded-lg p-3 max-h-56 overflow-y-auto">
            <p>{t('pd_nda_intro')}</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{t('pd_nda_p1')}</li>
              <li>{t('pd_nda_p2')}</li>
              <li>{t('pd_nda_p3')}</li>
              <li>{t('pd_nda_p4')}</li>
            </ul>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              {t('pd_nda_typeName')} <span className="font-semibold text-foreground">({partnerName})</span>
            </label>
            <Input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={partnerName}
              className="h-10"
              autoFocus
            />
          </div>

          <Button onClick={handleAccept} disabled={!matches} className="w-full h-11">
            {t('pd_nda_accept')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
