import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { businessTypes, workLocations, CategoryItem } from '@/lib/categories';
import { updateProfile } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { addSelfDeclaredLoan } from '@/lib/mfiApi';
import { t, getLanguage } from '@/lib/i18n';
import LangToggle from '@/components/LangToggle';
import { useLanguage } from '@/lib/useLanguage';

const CONSENT_VERSION = '2026-09-pilot-1';

function IconGrid({
  items,
  selected,
  onToggle,
}: {
  items: CategoryItem[];
  selected: string[];
  onToggle: (id: string) => void;
  multiSelect: boolean;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {items.map((item) => {
        const isSelected = selected.includes(item.id);
        return (
          <button
            key={item.id}
            onClick={() => onToggle(item.id)}
            className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 transition-all min-h-[100px] ${
              isSelected
                ? 'border-primary bg-primary/10 shadow-md'
                : 'border-border bg-card hover:bg-accent/50'
            }`}
          >
            <span className="text-3xl">{item.icon}</span>
            <span className="text-xs font-medium text-center leading-tight text-foreground">
              {t(item.labelKey)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function Onboarding() {
  useLanguage();
  const { user, profile, refreshProfile } = useAuth();
  const [step, setStep] = useState(-1); // -1 = welcome screen
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [otherTypeText, setOtherTypeText] = useState('');
  const [otherLocationText, setOtherLocationText] = useState('');

  // Privacy / consent step
  const [consentDone, setConsentDone] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentError, setConsentError] = useState(false);

  // Loan declaration state
  const [hasLoan, setHasLoan] = useState<null | boolean>(null);
  const [lenderName, setLenderName] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanTerm, setLoanTerm] = useState('');
  const [monthlyPayment, setMonthlyPayment] = useState('');
  const [busy, setBusy] = useState(false);

  const showOtherType = selectedTypes.includes('other');
  const showOtherLocation = selectedLocation === 'other_place';

  const toggleType = (id: string) =>
    setSelectedTypes((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));

  const toggleLocation = (id: string) => setSelectedLocation(id);

  const canContinueStep0 =
    selectedTypes.length > 0 && (!showOtherType || otherTypeText.trim().length > 0);
  const canContinueStep1 =
    !!selectedLocation && (!showOtherLocation || otherLocationText.trim().length > 0);
  const canFinishLoanStep =
    hasLoan === false || (hasLoan === true && lenderName.trim().length > 0 && Number(loanAmount) > 0);

  const handleFinish = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const types = selectedTypes.map((id) =>
        id === 'other' && otherTypeText.trim() ? `other:${otherTypeText.trim().slice(0, 80)}` : id
      );
      const location =
        selectedLocation === 'other_place' && otherLocationText.trim()
          ? `other_place:${otherLocationText.trim().slice(0, 80)}`
          : selectedLocation;
      await updateProfile(user.id, {
        business_types: types,
        work_location: location,
        onboarding_complete: true,
        language: getLanguage(),
      });

      if (hasLoan && lenderName.trim() && Number(loanAmount) > 0) {
        await addSelfDeclaredLoan({
          user_id: user.id,
          lender_name: lenderName.trim().slice(0, 120),
          amount: Number(loanAmount),
          term_months: loanTerm ? Number(loanTerm) : null,
          monthly_payment: monthlyPayment ? Number(monthlyPayment) : null,
          started_on: null,
          notes: null,
        });
      }

      await refreshProfile();
      // Onboarding renders outside any BrowserRouter — force navigation to
      // /record so the borrower shell always starts at a known valid route.
      window.location.replace('/record');
    } finally {
      setBusy(false);
    }
  };

  const totalSteps = 3;

  // Consent screen (shown once, right after the welcome screen)
  const consentScreen = (
    <div className="min-h-[100dvh] bg-background flex flex-col px-4 py-6 sm:px-6 sm:py-8">
      <div className="w-full max-w-sm mx-auto flex-1 flex flex-col">
        <h1 className="text-2xl font-bold text-foreground mb-1">{t('consentTitle')}</h1>
        <p className="text-muted-foreground mb-4 text-sm">{t('consentIntro')}</p>
        <ul className="space-y-3 text-sm text-foreground/90 flex-1">
          {[t('consentPoint1'), t('consentPoint2'), t('consentPoint3'), t('consentPoint4')].map((line, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-primary">•</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setConsentChecked((v) => !v)}
          className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left mt-6 transition-all ${
            consentChecked ? 'border-primary bg-primary/10' : 'border-border bg-card'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-md border-2 flex items-center justify-center text-sm font-bold shrink-0 ${
              consentChecked ? 'border-primary bg-primary text-primary-foreground' : 'border-border'
            }`}
          >
            {consentChecked ? '✓' : ''}
          </span>
          <span className="text-sm font-medium">{t('consentAgree')}</span>
        </button>
        {consentError && <p className="text-destructive text-sm mt-2">{t('consentRequired')}</p>}
        <Button
          onClick={async () => {
            if (!consentChecked) { setConsentError(true); return; }
            setConsentError(false);
            if (user) {
              try {
                await updateProfile(user.id, {
                  consent_at: new Date().toISOString(),
                  consent_version: CONSENT_VERSION,
                });
              } catch {
                /* consent is also implied by finishing onboarding */
              }
            }
            setConsentDone(true);
          }}
          className="w-full h-12 text-base font-semibold mt-4"
        >
          {t('next')}
        </Button>
      </div>
    </div>
  );

  // Step -1: welcome screen
  if (step === -1) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center px-5 py-6 text-center">
        <div className="w-full max-w-sm">
          <div className="text-6xl mb-6">👋</div>
          <h1 className="text-3xl font-bold text-foreground mb-3">
            {t('welcomeNuse')}, {profile?.name}!
          </h1>
          <p className="text-muted-foreground mb-8 text-base leading-relaxed">
            {t('welcomeNuseDesc')}
          </p>
          {/* The only time the language is asked. */}
          <div className="flex justify-center mb-8"><LangToggle /></div>
          <Button onClick={() => setStep(0)} className="w-full h-14 text-lg font-bold rounded-2xl">
            {t('letsGo')} →
          </Button>
        </div>
      </div>
    );
  }

  // Privacy / consent, before any question is asked
  if (!consentDone) return consentScreen;

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col px-4 py-6 sm:px-6 sm:py-8">
      <div className="w-full max-w-sm mx-auto flex-1 flex flex-col">
        <div className="flex gap-2 mb-6">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="flex-1 flex flex-col">
            <h1 className="text-2xl font-bold text-foreground mb-1">{t('whatDoYouSell')}</h1>
            <p className="text-muted-foreground mb-6">{t('selectActivities')}</p>
            <div className="flex-1 overflow-y-auto">
              <IconGrid items={businessTypes} selected={selectedTypes} onToggle={toggleType} multiSelect={true} />
              {showOtherType && (
                <div className="mt-4">
                  <label className="text-sm font-medium text-foreground mb-2 block">{t('specifyOther')}</label>
                  <Input value={otherTypeText} onChange={(e) => setOtherTypeText(e.target.value)} maxLength={80} placeholder="..." autoFocus />
                </div>
              )}
            </div>
            <Button onClick={() => setStep(1)} className="w-full h-12 text-base font-semibold mt-6" disabled={!canContinueStep0}>
              {t('next')}
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="flex-1 flex flex-col">
            <h1 className="text-2xl font-bold text-foreground mb-1">{t('whereDoYouWork')}</h1>
            <p className="text-muted-foreground mb-6">{t('selectLocation')}</p>
            <div className="flex-1 overflow-y-auto">
              <IconGrid items={workLocations} selected={selectedLocation ? [selectedLocation] : []} onToggle={toggleLocation} multiSelect={false} />
              {showOtherLocation && (
                <div className="mt-4">
                  <label className="text-sm font-medium text-foreground mb-2 block">{t('specifyOtherPlace')}</label>
                  <Input value={otherLocationText} onChange={(e) => setOtherLocationText(e.target.value)} maxLength={80} placeholder="..." autoFocus />
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" onClick={() => setStep(0)} className="flex-1 h-12 text-base">{t('back')}</Button>
              <Button onClick={() => setStep(2)} className="flex-1 h-12 text-base font-semibold" disabled={!canContinueStep1}>{t('next')}</Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto pb-2">
            <h1 className="text-2xl font-bold text-foreground mb-1">{t('hasLoanQuestion')}</h1>
            <p className="text-muted-foreground mb-4 text-sm">{t('hasLoanDesc')}</p>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                onClick={() => setHasLoan(false)}
                className={`p-4 rounded-xl border-2 transition-all text-center ${
                  hasLoan === false ? 'border-primary bg-primary/10' : 'border-border bg-card'
                }`}
              >
                <p className="font-medium">{t('no')}</p>
                <p className="text-xs text-muted-foreground">{t('noLoanNow')}</p>
              </button>
              <button
                onClick={() => setHasLoan(true)}
                className={`p-4 rounded-xl border-2 transition-all text-center ${
                  hasLoan === true ? 'border-primary bg-primary/10' : 'border-border bg-card'
                }`}
              >
                <p className="font-medium">{t('yes')}</p>
                <p className="text-xs text-muted-foreground">{t('hasActiveLoan')}</p>
              </button>
            </div>

            {hasLoan === true && (
              <div className="space-y-3">
                <div>
                  <Label className="text-sm">{t('lenderNameLabel')}</Label>
                  <Input value={lenderName} onChange={(e) => setLenderName(e.target.value)} placeholder={t('lenderNamePlaceholder')} />
                </div>
                <div>
                  <Label className="text-sm">{t('loanAmountLabel')}</Label>
                  <Input type="number" inputMode="numeric" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} placeholder="100000" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm">{t('loanTermLabel')}</Label>
                    <Input type="number" inputMode="numeric" value={loanTerm} onChange={(e) => setLoanTerm(e.target.value)} placeholder="12" />
                      </div>
                  <div>
                    <Label className="text-sm">{t('monthlyPaymentLabel')}</Label>
                    <Input type="number" inputMode="numeric" value={monthlyPayment} onChange={(e) => setMonthlyPayment(e.target.value)} placeholder="10000" />
                  </div>
                </div>
              </div>
            )}
            </div>{/* end scrollable area */}

            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1 h-12 text-base">{t('back')}</Button>
              <Button onClick={handleFinish} className="flex-1 h-12 text-base font-semibold" disabled={!canFinishLoanStep || busy}>
                {busy ? '…' : t('finish')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
