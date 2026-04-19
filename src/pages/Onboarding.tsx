import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { businessTypes, workLocations, CategoryItem } from '@/lib/categories';
import { updateProfile } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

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
    <div className="grid grid-cols-3 gap-3">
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
  const { user, refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [otherTypeText, setOtherTypeText] = useState('');
  const [otherLocationText, setOtherLocationText] = useState('');
  const [orgs, setOrgs] = useState<{ id: string; name: string }[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('organizations' as any)
      .select('id, name')
      .eq('status', 'active')
      .then(({ data }) => setOrgs((data as any) ?? []));
  }, []);

  const showOtherType = selectedTypes.includes('other');
  const showOtherLocation = selectedLocation === 'other_place';

  const toggleType = (id: string) =>
    setSelectedTypes((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));

  const toggleLocation = (id: string) => setSelectedLocation(id);

  const canContinueStep0 =
    selectedTypes.length > 0 && (!showOtherType || otherTypeText.trim().length > 0);
  const canContinueStep1 =
    !!selectedLocation && (!showOtherLocation || otherLocationText.trim().length > 0);

  const handleFinish = async () => {
    if (!user) return;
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
      ...(selectedOrgId ? { mfi_id: selectedOrgId } : {}),
    } as any);
    await refreshProfile();
  };

  const totalSteps = orgs.length > 0 ? 3 : 2;

  return (
    <div className="min-h-screen bg-background flex flex-col px-6 py-8">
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
              {orgs.length > 0 ? (
                <Button onClick={() => setStep(2)} className="flex-1 h-12 text-base font-semibold" disabled={!canContinueStep1}>{t('next')}</Button>
              ) : (
                <Button onClick={handleFinish} className="flex-1 h-12 text-base font-semibold" disabled={!canContinueStep1}>{t('finish')}</Button>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex-1 flex flex-col">
            <h1 className="text-2xl font-bold text-foreground mb-1">Are you with a microfinance partner?</h1>
            <p className="text-muted-foreground mb-6">Optional — link your account so they can support your loans.</p>
            <div className="flex-1 overflow-y-auto space-y-2">
              <button
                onClick={() => setSelectedOrgId(null)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                  selectedOrgId === null ? 'border-primary bg-primary/10' : 'border-border bg-card'
                }`}
              >
                <p className="font-medium">No partner</p>
                <p className="text-xs text-muted-foreground">I'm not currently with an MFI</p>
              </button>
              {orgs.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelectedOrgId(o.id)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                    selectedOrgId === o.id ? 'border-primary bg-primary/10' : 'border-border bg-card'
                  }`}
                >
                  <p className="font-medium">{o.name}</p>
                </button>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1 h-12 text-base">{t('back')}</Button>
              <Button onClick={handleFinish} className="flex-1 h-12 text-base font-semibold">{t('finish')}</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
