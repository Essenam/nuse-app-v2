import { forwardRef } from 'react';
import PhoneInputBase, { type Country } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { cn } from '@/lib/utils';

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  onCountryChange?: (country: Country | undefined) => void;
  defaultCountry?: Country;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

// Wraps react-phone-number-input with our design tokens. The library injects its own .PhoneInput*
// classes; we override them via the className below to keep parity with our shadcn Input.
export const PhoneInput = forwardRef<HTMLDivElement, PhoneInputProps>(function PhoneInput(
  { value, onChange, onCountryChange, defaultCountry, placeholder, disabled, className },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex h-12 w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-1 text-base shadow-sm focus-within:ring-1 focus-within:ring-ring',
        '[&_.PhoneInputCountry]:flex [&_.PhoneInputCountry]:items-center [&_.PhoneInputCountry]:gap-1',
        '[&_.PhoneInputInput]:flex-1 [&_.PhoneInputInput]:bg-transparent [&_.PhoneInputInput]:outline-none [&_.PhoneInputInput]:text-foreground [&_.PhoneInputInput]:placeholder:text-muted-foreground',
        '[&_.PhoneInputCountrySelectArrow]:text-muted-foreground',
        className,
      )}
    >
      <PhoneInputBase
        international
        defaultCountry={defaultCountry}
        value={value}
        onChange={(v) => onChange(v ?? '')}
        onCountryChange={onCountryChange}
        placeholder={placeholder}
        disabled={disabled}
      />
    </div>
  );
});
