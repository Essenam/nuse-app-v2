import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';

export default function Login() {
  useLanguage();
  const [isSignup, setIsSignup] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignup) {
        if (!name.trim() || !email.trim()) return;
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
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
            {isSignup ? t('getStarted') : t('welcomeBack')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <Input placeholder={t('name')} value={name} onChange={e => setName(e.target.value)} className="h-12 text-base" required />
          )}

          <Input placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-12 text-base" required />

          <Input
            placeholder={t('pin')}
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="h-12 text-base"
            minLength={6}
            required
          />

          {error && <p className="text-destructive text-sm text-center">{error}</p>}

          <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>
            {loading ? '...' : isSignup ? t('createAccount') : t('login')}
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
