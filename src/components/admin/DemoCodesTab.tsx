import { errorMessage, type ToastFn } from '@/lib/errors';
// Admin tab for generating and managing investor demo codes. Codes are short, human-readable, and
// tied to a specific investor + persona + expiry. Once created, you get a copyable shareable link
// and a WhatsApp share button.

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Copy, Send, Ban, Check, Eye, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PERSONA_LIST, type PersonaId } from '@/lib/demoPersonas';
import { useAuth } from '@/hooks/useAuth';

interface DemoCodeRow {
  id: string;
  code: string;
  investor_name: string;
  investor_email: string | null;
  persona: PersonaId;
  expires_at: string;
  revoked_at: string | null;
  accepted_nda_at: string | null;
  last_opened_at: string | null;
  open_count: number;
  created_at: string;
}

// Friendly random code: WORD-NNNN (e.g. SARAH-7K2P) — easy to read aloud, hard to brute-force enough
// for a non-sensitive demo gate.
function generateCode(investorName: string): string {
  const slug = investorName.trim().split(/\s+/)[0].toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'GUEST';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (const b of bytes) suffix += chars[b % chars.length];
  return `${slug}-${suffix}`;
}

export default function DemoCodesTab({ toast }: { toast: ToastFn }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<DemoCodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [persona, setPersona] = useState<PersonaId>('aicha');
  const [days, setDays] = useState(7);
  const [creating, setCreating] = useState(false);
  const [justCreated, setJustCreated] = useState<DemoCodeRow | null>(null);

  const refresh = async () => {
    const { data, error } = await supabase
      .from('demo_codes')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) toast({ title: error.message, variant: 'destructive' });
    else setRows((data ?? []) as DemoCodeRow[]);
    setLoading(false);
  };

  useEffect(() => { refresh(); }, []);

  const handleCreate = async () => {
    if (!name.trim() || !user) return;
    setCreating(true);
    try {
      const code = generateCode(name);
      const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('demo_codes')
        .insert({
          code,
          investor_name: name.trim(),
          investor_email: email.trim() || null,
          persona,
          expires_at: expiresAt,
          created_by: user.id,
        })
        .select()
        .single();
      if (error) throw error;
      setName(''); setEmail('');
      setJustCreated(data as DemoCodeRow);
      await refresh();
      toast({ title: 'Demo code created', duration: 2000 });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke this demo code? The investor will lose access immediately.')) return;
    const { error } = await supabase
      .from('demo_codes')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', id);
    if (error) toast({ title: error.message, variant: 'destructive' });
    else { toast({ title: 'Revoked', duration: 1500 }); refresh(); }
  };

  const buildLink = (code: string) => `${window.location.origin}/demo/${code}`;

  const copyLink = (code: string) => {
    const link = buildLink(code);
    navigator.clipboard.writeText(link);
    toast({ title: 'Link copied', description: link, duration: 2000 });
  };

  const shareWhatsApp = (row: DemoCodeRow) => {
    const link = buildLink(row.code);
    const msg = `Hi ${row.investor_name}, here's the confidential preview of NUSE I mentioned: ${link}\n\nCode expires ${new Date(row.expires_at).toLocaleDateString()}.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const statusBadge = (r: DemoCodeRow) => {
    if (r.revoked_at) return <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded-full">Revoked</span>;
    if (new Date(r.expires_at).getTime() < Date.now()) return <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Expired</span>;
    return <span className="text-xs bg-success/10 text-success px-2 py-0.5 rounded-full">Active</span>;
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4" /> New investor code
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input placeholder="Investor name (e.g. Sarah Chen)" value={name} onChange={(e) => setName(e.target.value)} className="h-10" />
            <Input placeholder="Email (optional)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Persona</label>
              <select
                value={persona}
                onChange={(e) => setPersona(e.target.value as PersonaId)}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {PERSONA_LIST.map((p) => (
                  <option key={p.id} value={p.id}>{p.avatar} {p.name} — {p.story}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Expires in</label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value={1}>1 day</option>
                <option value={3}>3 days</option>
                <option value={7}>7 days</option>
                <option value={14}>14 days</option>
                <option value={30}>30 days</option>
              </select>
            </div>
          </div>
          <Button onClick={handleCreate} disabled={creating || !name.trim()} className="w-full h-10">
            {creating ? 'Creating…' : 'Create demo code'}
          </Button>

          {justCreated && (
            <div className="bg-success/10 border border-success/30 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-success text-xs font-semibold">
                <Check className="w-4 h-4" /> Code ready for {justCreated.investor_name}
              </div>
              <div className="font-mono text-lg font-bold">{justCreated.code}</div>
              <div className="text-xs break-all text-muted-foreground">{buildLink(justCreated.code)}</div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => copyLink(justCreated.code)} className="gap-1 h-8">
                  <Copy className="w-3 h-3" /> Copy
                </Button>
                <Button size="sm" onClick={() => shareWhatsApp(justCreated)} className="gap-1 h-8 bg-success hover:bg-success/90 text-success-foreground">
                  <Send className="w-3 h-3" /> WhatsApp
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 p-0 sm:p-4">
          <h3 className="text-sm font-semibold mb-3 px-4 sm:px-0">All codes ({rows.length})</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Investor</TableHead>
                  <TableHead>Persona</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Opens</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">Loading…</TableCell></TableRow>
                )}
                {!loading && rows.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">No codes yet</TableCell></TableRow>
                )}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-bold">{r.code}</TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{r.investor_name}</div>
                      {r.investor_email && <div className="text-xs text-muted-foreground">{r.investor_email}</div>}
                    </TableCell>
                    <TableCell className="capitalize text-sm">{r.persona}</TableCell>
                    <TableCell>{statusBadge(r)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Eye className="w-3 h-3 text-muted-foreground" /> {r.open_count}
                      </div>
                      {r.last_opened_at && (
                        <div className="text-[10px] text-muted-foreground">
                          last {new Date(r.last_opened_at).toLocaleDateString()}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">{new Date(r.expires_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        <Button size="sm" variant="outline" onClick={() => copyLink(r.code)} className="h-7 px-2 gap-1">
                          <Copy className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => shareWhatsApp(r)} className="h-7 px-2 gap-1">
                          <Send className="w-3 h-3" />
                        </Button>
                        {!r.revoked_at && (
                          <Button size="sm" variant="ghost" onClick={() => handleRevoke(r.id)} className="h-7 px-2 text-destructive hover:text-destructive">
                            <Ban className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
