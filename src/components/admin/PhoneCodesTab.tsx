import { errorMessage, type ToastFn } from '@/lib/errors';
// Lets admins look up the active 6-digit verification code for a phone number, so they can reply
// to the user on WhatsApp. Calls the admin_get_pending_phone_code RPC (admin-only via has_role).
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Copy, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Result {
  code: string;
  expires_at: string;
  attempts: number;
}

function normalize(phone: string): string {
  const t = phone.trim();
  const hasPlus = t.startsWith('+');
  const digits = t.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export default function PhoneCodesTab({ toast }: { toast: ToastFn }) {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [notFound, setNotFound] = useState(false);

  async function lookup() {
    const normalized = normalize(phone);
    if (normalized.length < 6) {
      toast({ title: 'Enter a phone number', variant: 'destructive' });
      return;
    }
    setLoading(true);
    setResult(null);
    setNotFound(false);
    try {
      const { data, error } = await supabase.rpc('admin_get_pending_phone_code', {
        _phone: normalized,
      });
      if (error) throw error;
      const row = (data as Result[] | null)?.[0];
      if (!row) {
        setNotFound(true);
      } else {
        setResult(row);
      }
    } catch (e: unknown) {
      toast({ title: 'Lookup failed', description: errorMessage(e), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  function copyCode() {
    if (!result) return;
    navigator.clipboard.writeText(result.code);
    toast({ title: 'Code copied' });
  }

  function replyWhatsApp() {
    if (!result) return;
    const digits = normalize(phone).replace(/\D/g, '');
    const msg = `Your NUSE verification code is: ${result.code}`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6 space-y-3">
          <div>
            <h2 className="font-semibold mb-1">Look up phone verification code</h2>
            <p className="text-sm text-muted-foreground">
              Paste the phone number from the WhatsApp request (e.g. <code>+22890337796</code>) to retrieve
              the active 6-digit code, then reply to the user.
            </p>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="+22890337796"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && lookup()}
            />
            <Button onClick={lookup} disabled={loading} className="gap-1">
              <Search className="w-4 h-4" /> {loading ? 'Looking…' : 'Look up'}
            </Button>
          </div>

          {notFound && (
            <div className="text-sm text-muted-foreground bg-muted/50 rounded-md p-3">
              No active code for this number. Either it expired (codes last 10 minutes), the user
              already verified, or the number doesn't match exactly. Try with/without the leading <code>+</code>.
            </div>
          )}

          {result && (
            <div className="bg-secondary/30 border rounded-md p-4 space-y-2">
              <div className="text-3xl font-mono font-bold tracking-widest text-center">
                {result.code}
              </div>
              <div className="text-xs text-muted-foreground text-center">
                Expires {new Date(result.expires_at).toLocaleTimeString()} · attempts: {result.attempts}
              </div>
              <div className="flex gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={copyCode} className="flex-1 gap-1">
                  <Copy className="w-4 h-4" /> Copy
                </Button>
                <Button size="sm" onClick={replyWhatsApp} className="flex-1 gap-1">
                  <MessageCircle className="w-4 h-4" /> Reply on WhatsApp
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
