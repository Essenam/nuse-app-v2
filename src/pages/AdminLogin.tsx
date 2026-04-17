import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { Shield } from 'lucide-react';

export default function AdminLogin() {
  useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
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
          <div className="flex justify-center mb-3">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="w-7 h-7 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-primary mb-2">NUSE</h1>
          <p className="text-muted-foreground text-lg">{t('adminLogin')}</p>
        </div>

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
