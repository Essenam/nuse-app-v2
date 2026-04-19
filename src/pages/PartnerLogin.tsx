import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { Shield, LogOut } from 'lucide-react';
import Brand from '@/components/Brand';

export default function PartnerLogin() {
  useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeEmail, setActiveEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setActiveEmail(data.session?.user?.email ?? null);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Sign out any existing session first so we don't accidentally keep a borrower session.
      await supabase.auth.signOut();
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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setActiveEmail(null);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Brand size="md" showWordmark />
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
            <Shield className="w-3.5 h-3.5" />
            Partner sign-in
          </div>
        </div>

        {activeEmail && (
          <div className="mb-4 p-3 rounded-md border border-border bg-muted/40 text-sm">
            <p className="text-muted-foreground">
              Signed in as <span className="font-medium text-foreground">{activeEmail}</span>
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-1 inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <LogOut className="w-3 h-3" />
              Sign out & switch account
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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

        <a
          href="/"
          className="block w-full text-center mt-6 text-xs text-muted-foreground/60"
        >
          ← {t('backToUserLogin')}
        </a>
      </div>
    </div>
  );
}
