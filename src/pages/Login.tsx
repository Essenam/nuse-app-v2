import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { getSetting, SETTING_ADMIN_WHATSAPP } from '@/lib/appSettings';
import { openWhatsApp } from '@/lib/whatsapp';
import { MessageCircle } from 'lucide-react';
import Brand from '@/components/Brand';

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
  const [isSignup, setIsSignup] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [adminWhatsapp, setAdminWhatsapp] = useState<string | null>(null);

  useEffect(() => {
    if (!forgotOpen) return;
    getSetting(SETTING_ADMIN_WHATSAPP)
      .then(v => setAdminWhatsapp(v))
      .catch(() => setAdminWhatsapp(null));
  }, [forgotOpen]);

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

  if (forgotOpen) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center mb-8">
            <Brand size="md" showWordmark />
            <p className="text-muted-foreground text-lg mt-2">{t('forgotPin')}</p>
          </div>
          <p className="text-sm text-foreground/80 text-center mb-6">{t('forgotPinHelp')}</p>
          {adminWhatsapp && (
            <Button
              onClick={() => openWhatsApp(adminWhatsapp, t('contactAdminMessage'))}
              className="w-full h-12 gap-2 bg-success text-success-foreground hover:bg-success/90 mb-3"
            >
              <MessageCircle className="w-4 h-4" />
              {t('contactAdminWhatsapp')}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => setForgotOpen(false)}
            className="w-full h-12"
          >
            ← {t('backToLogin')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Brand size="lg" showWordmark />
          <p className="text-muted-foreground text-lg mt-2">
            {isSignup ? t('getStarted') : t('welcomeBack')}
          </p>
        </div>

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

          {!isSignup && (
            <button
              type="button"
              onClick={() => { setForgotOpen(true); setError(''); }}
              className="w-full text-center text-sm text-primary underline"
            >
              {t('forgotPin')}
            </button>
          )}

          <button
            type="button"
            onClick={() => { setIsSignup(!isSignup); setError(''); }}
            className="w-full text-center text-sm text-muted-foreground underline"
          >
            {isSignup ? t('welcomeBack') + ' →' : t('createAccount') + ' →'}
          </button>
        </form>
      </div>
    </div>
  );
}
