import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Trash2, CheckCircle2 } from 'lucide-react';
import { HEALTH_CATEGORIES } from '@/pages/Health';
import { t } from '@/lib/i18n';
import { setSetting } from '@/lib/appSettings';

const empty = { name: '', category: 'pharmacy', neighborhood: '', address: '', phone: '', whatsapp: '', hours: '', cost_note: '', accepts_amu: false, verified: true };

export default function HealthTab({ toast }: { toast: any }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<any>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [wa, setWa] = useState('');

  const { data: services = [] } = useQuery({
    queryKey: ['admin_health_services'],
    queryFn: async () => (await supabase.from('health_services').select('*').order('created_at', { ascending: false })).data ?? [],
  });
  const { data: reports = [] } = useQuery({
    queryKey: ['admin_health_reports'],
    queryFn: async () => (await supabase.from('health_service_reports').select('*, health_services(name)').eq('status', 'pending').order('created_at', { ascending: false })).data ?? [],
  });
  useEffect(() => { supabase.rpc('get_support_whatsapp' as any).then(({ data }) => setWa((data as string) ?? '')); }, []);

  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin_health_services'] }); qc.invalidateQueries({ queryKey: ['health_services'] }); qc.invalidateQueries({ queryKey: ['admin_health_reports'] }); };

  const save = async () => {
    if (!form.name.trim()) return;
    const payload = { ...form };
    for (const k of ['neighborhood', 'address', 'phone', 'whatsapp', 'hours', 'cost_note']) payload[k] = payload[k]?.trim() || null;
    const { error } = editId
      ? await supabase.from('health_services').update(payload).eq('id', editId)
      : await supabase.from('health_services').insert(payload);
    if (error) return toast({ title: error.message, variant: 'destructive' });
    setForm(empty); setEditId(null); refresh();
  };

  const field = (k: string, ph: string) => <Input placeholder={ph} value={form[k] ?? ''} onChange={e => setForm({ ...form, [k]: e.target.value })} />;

  return (
    <div className="space-y-4">
      <Card><CardContent className="pt-4 space-y-2">
        <h3 className="font-semibold">WhatsApp support</h3>
        <div className="flex gap-2">
          <Input value={wa} onChange={e => setWa(e.target.value)} placeholder="+228…" />
          <Button onClick={async () => { await setSetting('support_whatsapp', wa.trim()); qc.invalidateQueries({ queryKey: ['support_whatsapp'] }); toast({ title: '✓' }); }}>{t('save')}</Button>
        </div>
      </CardContent></Card>

      <Card><CardContent className="pt-4 space-y-2">
        <h3 className="font-semibold">{editId ? 'Edit place' : 'Add place'}</h3>
        {field('name', 'Name *')}
        <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
          {HEALTH_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {t(`healthCat_${c.id}`)}</option>)}
        </select>
        {field('neighborhood', 'Neighborhood (e.g. Bè, Adidogomé)')}
        {field('address', 'Address / landmark')}
        {field('phone', 'Phone')}
        {field('whatsapp', 'WhatsApp (optional)')}
        {field('hours', 'Hours (e.g. 24h/24, Lun–Sam 8h–18h)')}
        {field('cost_note', 'Cost note (e.g. Consultation 2 000 CFA)')}
        <label className="flex items-center gap-2 text-sm"><Switch checked={form.accepts_amu} onCheckedChange={v => setForm({ ...form, accepts_amu: v })} /> AMU</label>
        <label className="flex items-center gap-2 text-sm"><Switch checked={form.verified} onCheckedChange={v => setForm({ ...form, verified: v })} /> Verified</label>
        <div className="flex gap-2">
          <Button onClick={save}>{t('save')}</Button>
          {editId && <Button variant="outline" onClick={() => { setEditId(null); setForm(empty); }}>{t('cancel')}</Button>}
        </div>
      </CardContent></Card>

      <Card><CardContent className="pt-4 space-y-2">
        <h3 className="font-semibold">Reports ({reports.length})</h3>
        {reports.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
        {reports.map((r: any) => (
          <div key={r.id} className="flex items-center gap-2 text-sm border-b border-border py-2">
            <span className="flex-1">{r.health_services?.name} · {t(`healthReason_${r.reason}`)} · {new Date(r.created_at).toLocaleDateString()}</span>
            <Button size="sm" variant="outline" onClick={async () => { await supabase.from('health_service_reports').update({ status: 'resolved' }).eq('id', r.id); refresh(); }}><CheckCircle2 className="w-4 h-4" /></Button>
          </div>
        ))}
      </CardContent></Card>

      <Card><CardContent className="pt-4 space-y-2">
        <h3 className="font-semibold">Places ({services.length})</h3>
        {services.map((s: any) => (
          <div key={s.id} className="flex items-center gap-2 text-sm border-b border-border py-2">
            <button className="flex-1 text-left" onClick={() => { setEditId(s.id); setForm({ ...empty, ...s }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              {s.verified ? '✅' : '⏳'} {s.name} <span className="text-muted-foreground">· {t(`healthCat_${s.category}`)} · {s.neighborhood}</span>
            </button>
            <Button size="sm" variant="ghost" onClick={async () => { if (!confirm('Delete?')) return; await supabase.from('health_services').delete().eq('id', s.id); refresh(); }}><Trash2 className="w-4 h-4" /></Button>
          </div>
        ))}
      </CardContent></Card>
    </div>
  );
}
