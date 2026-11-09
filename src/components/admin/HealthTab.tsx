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
import { HEALTH_STARTER_RECORDS } from '@/lib/healthStarterRecords';

const TEXT_FIELDS = ['neighborhood', 'address', 'phone', 'whatsapp', 'hours', 'cost_note', 'amu_note', 'services_note', 'source_url', 'source_note', 'checked_at', 'next_review_at'];
const empty: any = { name: '', category: 'pharmacy', accepts_amu: false, status: 'draft', ...Object.fromEntries(TEXT_FIELDS.map(k => [k, ''])) };
const STATUS_ICON: Record<string, string> = { draft: '⏳', published: '✅', archived: '🗄️' };
const today = () => new Date().toISOString().slice(0, 10);

export default function HealthTab({ toast }: { toast: any }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<any>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [wa, setWa] = useState('');
  const [roster, setRoster] = useState({ valid_from: '', valid_through: '', source_url: 'https://www.inam.tg/pharmacies-de-garde/', checked_at: today(), lines: '' });

  const { data: services = [] } = useQuery({
    queryKey: ['admin_health_services'],
    queryFn: async () => (await supabase.from('health_services').select('*').order('status').order('name')).data ?? [],
  });
  const { data: reports = [] } = useQuery({
    queryKey: ['admin_health_reports'],
    queryFn: async () => (await supabase.from('health_service_reports').select('*, health_services(name)').eq('status', 'pending').order('created_at', { ascending: false })).data ?? [],
  });
  const { data: rosters = [] } = useQuery({
    queryKey: ['admin_rosters'],
    queryFn: async () => (await supabase.from('pharmacy_duty_rosters').select('*, pharmacy_duty_entries(id)').order('valid_from', { ascending: false })).data ?? [],
  });
  useEffect(() => { supabase.rpc('get_support_whatsapp' as any).then(({ data }) => setWa((data as string) ?? '')); }, []);

  const refresh = () => ['admin_health_services', 'health_services', 'admin_health_reports', 'admin_rosters', 'duty_roster'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));

  const save = async (status?: string) => {
    if (!form.name.trim()) return;
    const payload: any = { ...form, status: status ?? form.status };
    for (const k of TEXT_FIELDS) payload[k] = payload[k]?.toString().trim() || null;
    delete payload.id; delete payload.created_at; delete payload.updated_at; delete payload.verified_by; delete payload.verified_at; delete payload.verified; delete payload.active;
    if (payload.status === 'published' && (!payload.source_url || !payload.checked_at))
      return toast({ title: 'Source et date de vérification obligatoires avant publication', variant: 'destructive' });
    const { error } = editId
      ? await supabase.from('health_services').update(payload).eq('id', editId)
      : await supabase.from('health_services').insert(payload);
    if (error) return toast({ title: error.message, variant: 'destructive' });
    setForm(empty); setEditId(null); refresh(); toast({ title: '✓' });
  };

  const loadStarter = async () => {
    const existing = new Set(services.map((s: any) => s.name));
    const rows = HEALTH_STARTER_RECORDS.filter(r => !existing.has(r.name));
    if (!rows.length) return toast({ title: 'Déjà chargés' });
    const { error } = await supabase.from('health_services').insert(rows as any);
    toast({ title: error ? error.message : `${rows.length} brouillons ajoutés`, variant: error ? 'destructive' : undefined });
    refresh();
  };

  const saveRoster = async () => {
    const { valid_from, valid_through, source_url, checked_at, lines } = roster;
    if (!valid_from || !valid_through || !source_url || !checked_at) return toast({ title: 'Dates et source obligatoires', variant: 'destructive' });
    if (valid_through < valid_from) return toast({ title: 'La date de fin est avant le début', variant: 'destructive' });
    const entries = lines.split('\n').map(l => l.split(';').map(x => x.trim())).filter(p => p[0]);
    if (!entries.length) return toast({ title: 'Ajoutez au moins une pharmacie', variant: 'destructive' });
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from('pharmacy_duty_rosters').insert({ valid_from, valid_through, source_url, checked_at, created_by: user?.id }).select('id').single();
    if (error) return toast({ title: error.message, variant: 'destructive' });
    const { error: e2 } = await supabase.from('pharmacy_duty_entries').insert(entries.map(([pharmacy_name, neighborhood, phone]) => ({ roster_id: data.id, pharmacy_name, neighborhood: neighborhood || null, phone: phone || null })));
    if (e2) return toast({ title: e2.message, variant: 'destructive' });
    setRoster({ ...roster, valid_from: '', valid_through: '', lines: '' }); refresh(); toast({ title: '✓' });
  };

  const field = (k: string, ph: string, type = 'text') => (
    <label className="block text-xs text-muted-foreground">{ph}
      <Input type={type} value={form[k] ?? ''} onChange={e => setForm({ ...form, [k]: e.target.value })} />
    </label>
  );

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
        <h3 className="font-semibold">{editId ? 'Vérifier / modifier la fiche' : 'Ajouter un lieu'}</h3>
        <p className="text-xs text-muted-foreground">Ne remplissez que les informations confirmées. Laissez vide si inconnu.</p>
        {field('name', 'Nom *')}
        <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
          {HEALTH_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {t(`healthCat_${c.id}`)}</option>)}
        </select>
        {field('neighborhood', 'Quartier')}
        {field('address', 'Adresse / repère')}
        {field('phone', 'Téléphone')}
        {field('whatsapp', 'WhatsApp')}
        {field('hours', 'Horaires')}
        {field('cost_note', 'Tarifs')}
        {field('services_note', 'Services')}
        {field('amu_note', 'Note AMU (interne)')}
        <label className="flex items-center gap-2 text-sm"><Switch checked={form.accepts_amu} onCheckedChange={v => setForm({ ...form, accepts_amu: v })} /> Convention AMU confirmée</label>
        {field('source_url', 'Lien de la source *')}
        {field('source_note', 'Note sur la source')}
        {field('checked_at', 'Date de vérification *', 'date')}
        {field('next_review_at', 'Prochaine vérification', 'date')}
        {editId && <p className="text-xs">Statut : {STATUS_ICON[form.status]} {form.status}{form.verified_at ? ` · vérifié le ${new Date(form.verified_at).toLocaleDateString('fr-FR')}` : ''}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => save('draft')}>Garder en brouillon</Button>
          <Button onClick={() => save('published')}>Publier</Button>
          {editId && <Button variant="outline" onClick={() => save('archived')}>Archiver</Button>}
          {editId && <Button variant="ghost" onClick={() => { setEditId(null); setForm(empty); }}>{t('cancel')}</Button>}
        </div>
      </CardContent></Card>

      <Card><CardContent className="pt-4 space-y-2">
        <h3 className="font-semibold">Signalements ({reports.length})</h3>
        {reports.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
        {reports.map((r: any) => (
          <div key={r.id} className="flex items-center gap-2 text-sm border-b border-border py-2">
            <span className="flex-1">{r.health_services?.name} · {t(`healthReason_${r.reason}`)} · {new Date(r.created_at).toLocaleDateString()}</span>
            <Button size="sm" variant="outline" onClick={async () => { await supabase.from('health_service_reports').update({ status: 'resolved' }).eq('id', r.id); refresh(); }}><CheckCircle2 className="w-4 h-4" /></Button>
          </div>
        ))}
      </CardContent></Card>

      <Card><CardContent className="pt-4 space-y-2">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold flex-1">Lieux ({services.length})</h3>
          <Button size="sm" variant="outline" onClick={loadStarter}>Charger la liste de départ</Button>
        </div>
        <p className="text-xs text-muted-foreground">⏳ brouillon (privé) · ✅ publié · 🗄️ archivé</p>
        {services.map((s: any) => (
          <div key={s.id} className="flex items-center gap-2 text-sm border-b border-border py-2">
            <button className="flex-1 text-left" onClick={() => { setEditId(s.id); setForm({ ...empty, ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v ?? ''])) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              {STATUS_ICON[s.status] ?? '⏳'} {s.name} <span className="text-muted-foreground">· {t(`healthCat_${s.category}`)}{s.next_review_at && s.next_review_at < today() ? ' · ⚠️ à revérifier' : ''}</span>
            </button>
            <Button size="sm" variant="ghost" onClick={async () => { if (!confirm('Supprimer ?')) return; await supabase.from('health_services').delete().eq('id', s.id); refresh(); }}><Trash2 className="w-4 h-4" /></Button>
          </div>
        ))}
      </CardContent></Card>

      <Card><CardContent className="pt-4 space-y-2">
        <h3 className="font-semibold">💊 Pharmacies de garde</h3>
        <p className="text-xs text-muted-foreground">Une liste par période. Elle disparaît automatiquement pour les utilisatrices après la date de fin.</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-muted-foreground">Du *<Input type="date" value={roster.valid_from} onChange={e => setRoster({ ...roster, valid_from: e.target.value })} /></label>
          <label className="text-xs text-muted-foreground">Au *<Input type="date" value={roster.valid_through} onChange={e => setRoster({ ...roster, valid_through: e.target.value })} /></label>
        </div>
        <label className="block text-xs text-muted-foreground">Source *<Input value={roster.source_url} onChange={e => setRoster({ ...roster, source_url: e.target.value })} /></label>
        <label className="block text-xs text-muted-foreground">Vérifié le *<Input type="date" value={roster.checked_at} onChange={e => setRoster({ ...roster, checked_at: e.target.value })} /></label>
        <label className="block text-xs text-muted-foreground">Une pharmacie par ligne : Nom ; Quartier ; Téléphone
          <textarea className="w-full min-h-[100px] rounded-md border border-input bg-background p-2 text-sm" value={roster.lines} onChange={e => setRoster({ ...roster, lines: e.target.value })} />
        </label>
        <Button onClick={saveRoster}>{t('save')}</Button>
        {rosters.map((r: any) => {
          const state = r.valid_through < today() ? '🗄️ expirée' : r.valid_from > today() ? '🕒 à venir' : '✅ en cours';
          return (
            <div key={r.id} className="flex items-center gap-2 text-sm border-b border-border py-2">
              <span className="flex-1">{state} · {r.valid_from} → {r.valid_through} · {r.pharmacy_duty_entries?.length ?? 0} pharmacies</span>
              <Button size="sm" variant="ghost" onClick={async () => { if (!confirm('Supprimer ?')) return; await supabase.from('pharmacy_duty_rosters').delete().eq('id', r.id); refresh(); }}><Trash2 className="w-4 h-4" /></Button>
            </div>
          );
        })}
      </CardContent></Card>
    </div>
  );
}
