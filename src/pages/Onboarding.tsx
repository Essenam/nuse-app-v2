import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { businessTypes, workLocations, CategoryItem } from '@/lib/categories';
import { getUser, saveUser } from '@/lib/storage';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';

interface OnboardingProps {
  onComplete: () => void;
}

function IconGrid({
  items,
  selected,
  onToggle,
  multiSelect,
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

export default function Onboarding({ onComplete }: OnboardingProps) {
  useLanguage();
  const [step, setStep] = useState(0);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');

  const toggleType = (id: string) => {
    setSelectedTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const toggleLocation = (id: string) => {
    setSelectedLocation(id);
  };

  const handleFinish = () => {
    const user = getUser();
    if (user) {
      saveUser({
        ...user,
        businessTypes: selectedTypes,
        workLocation: selectedLocation,
        onboardingComplete: true,
      });
    }
    onComplete();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col px-6 py-8">
      <div className="w-full max-w-sm mx-auto flex-1 flex flex-col">
        {/* Progress */}
        <div className="flex gap-2 mb-6">
          {[0, 1].map((i) => (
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
            <h1 className="text-2xl font-bold text-foreground mb-1">
              {t('whatDoYouSell')}
            </h1>
            <p className="text-muted-foreground mb-6">{t('selectActivities')}</p>

            <div className="flex-1 overflow-y-auto">
              <IconGrid
                items={businessTypes}
                selected={selectedTypes}
                onToggle={toggleType}
                multiSelect={true}
              />
            </div>

            <Button
              onClick={() => setStep(1)}
              className="w-full h-12 text-base font-semibold mt-6"
              disabled={selectedTypes.length === 0}
            >
              {t('next')}
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="flex-1 flex flex-col">
            <h1 className="text-2xl font-bold text-foreground mb-1">
              {t('whereDoYouWork')}
            </h1>
            <p className="text-muted-foreground mb-6">{t('selectLocation')}</p>

            <div className="flex-1 overflow-y-auto">
              <IconGrid
                items={workLocations}
                selected={selectedLocation ? [selectedLocation] : []}
                onToggle={toggleLocation}
                multiSelect={false}
              />
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => setStep(0)}
                className="flex-1 h-12 text-base"
              >
                {t('back')}
              </Button>
              <Button
                onClick={handleFinish}
                className="flex-1 h-12 text-base font-semibold"
                disabled={!selectedLocation}
              >
                {t('finish')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
