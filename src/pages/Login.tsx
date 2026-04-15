import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { saveUser, login, getUser } from '@/lib/storage';
import { t } from '@/lib/i18n';

interface LoginProps {
  onLogin: () => void;
}

export default function Login({ onLogin }: LoginProps) {
  const existingUser = getUser();
  const [isSignup, setIsSignup] = useState(!existingUser);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(existingUser?.phone || '');
  const [businessType, setBusinessType] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (pin.length !== 4) {
      setError(t('enterPin'));
      return;
    }

    if (isSignup) {
      if (!name.trim() || !phone.trim()) return;
      saveUser({ name: name.trim(), phone: phone.trim(), businessType: businessType.trim(), language: 'en', pin });
      login();
      onLogin();
    } else {
      const user = getUser();
      if (user && user.pin === pin && user.phone === phone) {
        login();
        onLogin();
      } else {
        setError('Incorrect PIN or phone number');
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">NUSE</h1>
          <p className="text-muted-foreground text-lg">
            {isSignup ? t('getStarted') : t('welcomeBack')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <>
              <Input
                placeholder={t('name')}
                value={name}
                onChange={e => setName(e.target.value)}
                className="h-12 text-base"
                required
              />
              <Input
                placeholder={t('businessType')}
                value={businessType}
                onChange={e => setBusinessType(e.target.value)}
                className="h-12 text-base"
              />
            </>
          )}

          <Input
            placeholder={t('phone')}
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            className="h-12 text-base"
            required
          />

          <div>
            <Input
              placeholder="● ● ● ●"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="h-12 text-center text-2xl tracking-[0.5em] font-bold"
              required
            />
            <p className="text-xs text-muted-foreground mt-1 text-center">{t('enterPin')}</p>
          </div>

          {error && <p className="text-destructive text-sm text-center">{error}</p>}

          <Button type="submit" className="w-full h-12 text-base font-semibold">
            {isSignup ? t('createAccount') : t('login')}
          </Button>
        </form>

        <button
          onClick={() => { setIsSignup(!isSignup); setError(''); }}
          className="w-full text-center mt-4 text-sm text-muted-foreground underline"
        >
          {isSignup ? t('welcomeBack') + ' →' : t('createAccount') + ' →'}
        </button>
      </div>
    </div>
  );
}
