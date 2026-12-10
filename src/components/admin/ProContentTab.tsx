import { errorMessage, type ToastFn } from '@/lib/errors';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit2, Trash2, ChevronUp, ChevronDown, Eye, EyeOff, Sparkles } from 'lucide-react';
import { getAllProLessons, upsertProLesson, deleteProLesson, type ProLesson } from '@/lib/proApi';
import { setUserTier } from '@/lib/proApi';
import { supabase } from '@/integrations/supabase/client';

const EMPTY: Partial<ProLesson> = {
  title_fr: '', title_en: '', description_fr: '', description_en: '',
  video_url: '', thumbnail_url: '', duration_label: '', order_index: 0, active: true,
};

function LessonForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Partial<ProLesson>;
  onSave: (l: Partial<ProLesson>) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.title_fr?.trim() && !form.title_en?.trim()) return;
    setBusy(true);
    try { await onSave(form); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-3 p-4 border rounded-xl bg-muted/30">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Titre (FR) *</Label>
          <Input value={form.title_fr ?? ''} onChange={set('title_fr')} placeholder="Comprendre votre bénéfice" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Title (EN)</Label>
          <Input value={form.title_en ?? ''} onChange={set('title_en')} placeholder="Understanding your profit" />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label className="text-xs">Description (FR)</Label>
          <Textarea value={form.description_fr ?? ''} onChange={set('description_fr')} rows={2} />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label className="text-xs">Description (EN)</Label>
          <Textarea value={form.description_en ?? ''} onChange={set('description_en')} rows={2} />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label className="text-xs">URL vidéo (YouTube embed, Vimeo, ou chemin /videos/…)</Label>
          <Input value={form.video_url ?? ''} onChange={set('video_url')} placeholder="https://www.youtube.com/embed/..." />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Durée (ex. 3 min)</Label>
          <Input value={form.duration_label ?? ''} onChange={set('duration_label')} placeholder="3 min" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Ordre</Label>
          <Input type="number" value={form.order_index ?? 0} onChange={set('order_index')} />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={!!form.active}
            onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
            className="rounded"
          />
          Active (visible aux utilisateurs Pro)
        </label>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={handleSave} disabled={busy || (!form.title_fr?.trim() && !form.title_en?.trim())}>
          {busy ? '…' : 'Enregistrer'}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Annuler</Button>
      </div>
    </div>
  );
}

export default function ProContentTab({ toast }: { toast: ToastFn }) {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [tierPhone, setTierPhone] = useState('');
  const [tierBusy, setTierBusy] = useState(false);

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['admin-pro-lessons'],
    queryFn: getAllProLessons,
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-pro-lessons'] });

  const handleSave = async (form: Partial<ProLesson>) => {
    await upsertProLesson(form);
    toast({ title: form.id ? 'Leçon mise à jour' : 'Leçon créée', duration: 1500 });
    refresh();
    setAdding(false);
    setEditing(null);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Supprimer "${title}" ?`)) return;
    await deleteProLesson(id);
    toast({ title: 'Leçon supprimée', duration: 1500 });
    refresh();
  };

  const handleToggleActive = async (lesson: ProLesson) => {
    await upsertProLesson({ ...lesson, active: !lesson.active });
    refresh();
  };

  const handleReorder = async (lesson: ProLesson, dir: 'up' | 'down') => {
    const sorted = [...lessons].sort((a, b) => a.order_index - b.order_index);
    const idx = sorted.findIndex((l) => l.id === lesson.id);
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const swap = sorted[swapIdx];
    await Promise.all([
      upsertProLesson({ ...lesson, order_index: swap.order_index }),
      upsertProLesson({ ...swap, order_index: lesson.order_index }),
    ]);
    refresh();
  };

  const handleUpgradeTier = async (tier: 'free' | 'pro') => {
    const phone = tierPhone.trim();
    if (!phone) return;
    setTierBusy(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name')
        .eq('phone', phone)
        .maybeSingle();
      if (error) throw error;
      if (!data) { toast({ title: 'Aucun compte trouvé pour ce numéro', variant: 'destructive' }); return; }
      await setUserTier(data.id, tier);
      toast({ title: `${data.name} passé en ${tier.toUpperCase()}` });
      setTierPhone('');
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? 'Erreur', variant: 'destructive' });
    } finally {
      setTierBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tier management */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold">Gestion des comptes Pro</h3>
          </div>
          <p className="text-xs text-muted-foreground">Saisir le numéro de téléphone d'un utilisateur pour changer son niveau d'accès.</p>
          <div className="flex gap-2 flex-wrap">
            <Input
              value={tierPhone}
              onChange={(e) => setTierPhone(e.target.value)}
              placeholder="+228…"
              className="w-48"
            />
            <Button size="sm" onClick={() => handleUpgradeTier('pro')} disabled={tierBusy || !tierPhone.trim()}>
              Passer en Pro
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleUpgradeTier('free')} disabled={tierBusy || !tierPhone.trim()}>
              Repasser en Free
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lessons list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Leçons Pro ({lessons.length})</h3>
          <Button size="sm" onClick={() => setAdding(true)} className="gap-1">
            <Plus className="w-4 h-4" /> Nouvelle leçon
          </Button>
        </div>

        {adding && (
          <LessonForm
            initial={{ ...EMPTY, order_index: lessons.length + 1 }}
            onSave={handleSave}
            onCancel={() => setAdding(false)}
          />
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : lessons.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune leçon. Créez-en une ci-dessus.</p>
        ) : (
          <div className="space-y-2">
            {[...lessons].sort((a, b) => a.order_index - b.order_index).map((lesson) => (
              <div key={lesson.id}>
                {editing === lesson.id ? (
                  <LessonForm
                    initial={lesson}
                    onSave={(form) => handleSave({ ...form, id: lesson.id })}
                    onCancel={() => setEditing(null)}
                  />
                ) : (
                  <Card className={!lesson.active ? 'opacity-50' : ''}>
                    <CardContent className="py-3 px-4 flex items-center gap-3">
                      <div className="flex flex-col gap-0.5 shrink-0">
                        <button onClick={() => handleReorder(lesson, 'up')} className="text-muted-foreground hover:text-foreground">
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[10px] text-center text-muted-foreground">{lesson.order_index}</span>
                        <button onClick={() => handleReorder(lesson, 'down')} className="text-muted-foreground hover:text-foreground">
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm truncate">{lesson.title_fr || lesson.title_en}</p>
                          <Badge variant="outline" className="text-[10px]">
                            {lesson.active ? 'Active' : 'Inactive'}
                          </Badge>
                          {lesson.video_url && <Badge variant="secondary" className="text-[10px]">Vidéo</Badge>}
                          {lesson.duration_label && <span className="text-[10px] text-muted-foreground">{lesson.duration_label}</span>}
                        </div>
                        {lesson.description_fr && (
                          <p className="text-xs text-muted-foreground truncate mt-0.5">{lesson.description_fr}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="sm" onClick={() => handleToggleActive(lesson)} className="h-7 w-7 p-0">
                          {lesson.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(lesson.id)} className="h-7 w-7 p-0">
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(lesson.id, lesson.title_fr || lesson.title_en)} className="h-7 w-7 p-0 text-destructive">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
