import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';

// Regular users get a derived email from phone number for Supabase auth
function phoneToEmail(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  return `${cleaned}@nuse.local`;
}

// PIN is padded to meet Supabase's 6-char minimum
function pinToPassword(pin: string): string {
  return `nuse_${pin}`;
}

export default function Login() {
  useLanguage();
  const [mode, setMode] = useState<'user' | 'admin'>('user');
  const [isSignup, setIsSignup] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pin.length !== 4) { setError(t('enterPin')); return; }
    setLoading(true);

    const derivedEmail = phoneToEmail(phone);
    const derivedPassword = pinToPassword(pin);

    try {
      if (isSignup) {
        if (!name.trim() || !phone.trim()) return;
        const { error } = await supabase.auth.signUp({
          email: derivedEmail,
          password: derivedPassword,
          options: { data: { name: name.trim(), phone: phone.trim() } },
        });
        if (error) {
          if (error.message.includes('already registered')) {
            setError(t('incorrectLogin'));
          } else {
            throw error;
          }
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: derivedEmail,
          password: derivedPassword,
        });
        if (error) { setError(t('incorrectLogin')); return; }
      }
    } catch (err: any) {
      setError(err.message || t('incorrectLogin'));
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) { setError(t('incorrectLogin')); return; }
    } catch (err: any) {
      setError(err.message || t('incorrectLogin'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">NUSE</h1>
          <p className="text-muted-foreground text-lg">
            {mode === 'admin'
              ? 'Admin Login'
              : isSignup ? t('getStarted') : t('welcomeBack')}
          </p>
        </div>

        {mode === 'user' ? (
          <form onSubmit={handleUserSubmit} className="space-y-4">
            {isSignup && (
              <Input
                placeholder={t('name')}
                value={name}
                onChange={e => setName(e.target.value)}
                className="h-12 text-base"
                required
              />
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

            <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>
              {loading ? '...' : isSignup ? t('createAccount') : t('login')}
            </Button>

            <button
              type="button"
              onClick={() => { setIsSignup(!isSignup); setError(''); }}
              className="w-full text-center text-sm text-muted-foreground underline"
            >
              {isSignup ? t('welcomeBack') + ' →' : t('createAccount') + ' →'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <Input
              placeholder="Email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="h-12 text-base"
              required
            />
            <Input
              placeholder="Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="h-12 text-base"
              minLength={6}
              required
            />

            {error && <p className="text-destructive text-sm text-center">{error}</p>}

            <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>
              {loading ? '...' : t('login')}
            </Button>
          </form>
        )}

        <button
          type="button"
          onClick={() => { setMode(mode === 'user' ? 'admin' : 'user'); setError(''); }}
          className="w-full text-center mt-6 text-xs text-muted-foreground/60"
        >
          {mode === 'user' ? '🛡️ Admin' : '← ' + t('login')}
        </button>
      </div>
    </div>
  );
}
