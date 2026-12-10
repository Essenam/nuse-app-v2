import { errorMessage } from '@/lib/errors';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { Shield, LogOut, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import Brand from '@/components/Brand';

export default function PartnerLogin() {
  useLanguage();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [activeEmail, setActiveEmail] = useState<string | null>(null);

  const [showForm, setShowForm]     = useState(false);
  const [reqName,  setReqName]      = useState('');
  const [reqEmail, setReqEmail]     = useState('');
  const [reqOrg,   setReqOrg]       = useState('');
  const [reqPhone, setReqPhone]     = useState('');
  const [reqMsg,   setReqMsg]       = useState('');
  const [reqBusy,  setReqBusy]      = useState(false);
  const [reqDone,  setReqDone]      = useState(false);
  const [reqError, setReqError]     = useState('');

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
      await supabase.auth.signOut();
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) { setError(t('incorrectLogin')); return; }
    } catch (err: unknown) {
      setError(errorMessage(err) || t('incorrectLogin'));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setActiveEmail(null);
  };

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError('');
    setReqBusy(true);
    try {
      const { error } = await supabase.from('partner_requests').insert({
        name:         reqName.trim(),
        email:        reqEmail.trim(),
        organization: reqOrg.trim(),
        phone:        reqPhone.trim() || null,
        message:      reqMsg.trim() || null,
      });
      if (error) throw error;
      setReqDone(true);
    } catch (err: unknown) {
      setReqError(errorMessage(err) || 'Failed to send. Try emailing partner@nuseapp.com directly.');
    } finally {
      setReqBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <Brand size="md" showWordmark />
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
            <Shield className="w-3.5 h-3.5" />
            Partner portal
          </div>
        </div>

        {/* Active session warning */}
        {activeEmail && (
          <div className="mb-4 p-3 rounded-md border border-border bg-muted/40 text-sm">
            <p className="text-muted-foreground">
              Signed in as <span className="font-medium text-foreground">{activeEmail}</span>
            </p>
            <button type="button" onClick={handleSignOut}
              className="mt-1 inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
              <LogOut className="w-3 h-3" /> Sign out &amp; switch account
            </button>
          </div>
        )}

        {/* Sign in */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input placeholder="Email" type="email" value={email}
            onChange={e => setEmail(e.target.value)}
            className="h-12 text-base" autoComplete="email" required />
          <Input placeholder="Password" type="password" value={password}
            onChange={e => setPassword(e.target.value)}
            className="h-12 text-base" autoComplete="current-password" minLength={6} required />
          {error && <p className="text-destructive text-sm text-center">{error}</p>}
          <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>
            {loading ? '...' : 'Sign in'}
          </Button>
        </form>

        {/* Request access */}
        <div className="mt-6 border border-border rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setShowForm(v => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-accent/50 transition-colors"
          >
            <span>Need access? Request it here</span>
            {showForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showForm && (
            <div className="px-4 pb-4 border-t border-border bg-muted/20">
              {reqDone ? (
                <div className="py-4 flex flex-col items-center gap-2 text-center">
                  <CheckCircle2 className="w-10 h-10 text-green-500" />
                  <p className="text-sm font-medium">Request sent!</p>
                  <p className="text-xs text-muted-foreground">
                    We'll review it and get back to you within 48 hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleRequest} className="space-y-3 pt-3">
                  <Input placeholder="Full name *" value={reqName}
                    onChange={e => setReqName(e.target.value)} className="h-10 text-sm" required />
                  <Input placeholder="Work email *" type="email" value={reqEmail}
                    onChange={e => setReqEmail(e.target.value)} className="h-10 text-sm" required />
                  <Input placeholder="Organization / MFI name *" value={reqOrg}
                    onChange={e => setReqOrg(e.target.value)} className="h-10 text-sm" required />
                  <Input placeholder="Phone (optional)" type="tel" value={reqPhone}
                    onChange={e => setReqPhone(e.target.value)} className="h-10 text-sm" />
                  <Textarea placeholder="Brief description of your organization (optional)"
                    value={reqMsg} onChange={e => setReqMsg(e.target.value)}
                    className="text-sm resize-none" rows={2} />
                  {reqError && <p className="text-destructive text-xs">{reqError}</p>}
                  <Button type="submit" size="sm" className="w-full" disabled={reqBusy}>
                    {reqBusy ? '...' : 'Send request'}
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>

        <a href="/" className="block w-full text-center mt-5 text-xs text-muted-foreground/60">
          &larr; {t('backToUserLogin')}
        </a>
      </div>
    </div>
  );
}
