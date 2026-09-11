import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Package, AlertTriangle, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface Item {
  id: string;
  name: string;
  qty: number;
  unit: string;
  cost_per_unit: number;
  alert_threshold: number;
  user_id: string;
}

async function getInventory(userId: string): Promise<Item[]> {
  const { data, error } = await supabase
    .from('inventory_items' as any)
    .select('*')
    .eq('user_id', userId)
    .order('name');
  if (error) throw error;
  return (data ?? []) as unknown as Item[];
}

export default function ProInventory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('unité');
  const [cost, setCost] = useState('');
  const [alert, setAlert] = useState('5');
  const [busy, setBusy] = useState(false);

  const { data: items = [], isLoading } = useQuery<Item[]>({
    queryKey: ['inventory', user?.id],
    queryFn: () => getInventory(user!.id),
    enabled: !!user,
  });

  const lowStock = items.filter((i) => i.qty <= i.alert_threshold);

  const handleAdd = async () => {
    if (!user || !name.trim() || !qty) return;
    setBusy(true);
    try {
      const { error } = await supabase.from('inventory_items' as any).insert({
        user_id: user.id,
        name: name.trim(),
        qty: Number(qty),
        unit: unit.trim() || 'unité',
        cost_per_unit: cost ? Number(cost) : 0,
        alert_threshold: Number(alert) || 5,
      });
      if (error) throw error;
      toast({ title: 'Article ajouté' });
      setName(''); setQty(''); setCost(''); setAlert('5'); setShowAdd(false);
      qc.invalidateQueries({ queryKey: ['inventory', user.id] });
    } catch (e: any) {
      toast({ title: 'Erreur', description: e?.message, variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await supabase.from('inventory_items' as any).delete().eq('id', id);
    qc.invalidateQueries({ queryKey: ['inventory', user.id] });
  };

  const handleQtyChange = async (id: string, delta: number) => {
    if (!user) return;
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const newQty = Math.max(0, item.qty + delta);
    await supabase.from('inventory_items' as any).update({ qty: newQty }).eq('id', id);
    qc.invalidateQueries({ queryKey: ['inventory', user.id] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Stock</h1>
          <p className="text-sm text-muted-foreground">{items.length} article{items.length !== 1 ? 's' : ''} suivi{items.length !== 1 ? 's' : ''}</p>
        </div>
        <Button size="sm" onClick={() => setShowAdd((v) => !v)} className="gap-1.5">
          <Plus className="w-4 h-4" /> Ajouter
        </Button>
      </div>

      {lowStock.length > 0 && (
        <Card className="border-amber-300 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="pt-3 pb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="text-sm text-amber-700 dark:text-amber-400">
              {lowStock.length} article{lowStock.length > 1 ? 's' : ''} en stock faible : {lowStock.map((i) => i.name).join(', ')}
            </p>
          </CardContent>
        </Card>
      )}

      {showAdd && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Nom de l'article *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Tomates, Tissu…" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Quantité *</Label>
                <Input type="number" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="10" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Unité</Label>
                <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, pièce…" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Coût unitaire (CFA)</Label>
                <Input type="number" inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="500" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Alerte si ≤</Label>
                <Input type="number" inputMode="numeric" value={alert} onChange={(e) => setAlert(e.target.value)} placeholder="5" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} disabled={busy || !name.trim() || !qty}>
                {busy ? '…' : 'Enregistrer'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}>Annuler</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="pt-8 pb-8 text-center space-y-2">
            <Package className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="text-sm font-medium">Aucun article suivi</p>
            <p className="text-xs text-muted-foreground">Ajoutez vos produits pour suivre votre stock.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <Card key={item.id} className={item.qty <= item.alert_threshold ? 'border-amber-300' : ''}>
              <CardContent className="py-3 px-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm">{item.name}</p>
                    {item.qty <= item.alert_threshold && (
                      <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300">Stock faible</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {item.cost_per_unit > 0 && `${item.cost_per_unit.toLocaleString('fr-FR')} CFA/${item.unit}`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleQtyChange(item.id, -1)}
                    className="w-7 h-7 rounded-full border flex items-center justify-center text-sm hover:bg-accent"
                  >−</button>
                  <span className="w-12 text-center font-semibold text-sm tabular-nums">
                    {item.qty} {item.unit}
                  </span>
                  <button
                    onClick={() => handleQtyChange(item.id, +1)}
                    className="w-7 h-7 rounded-full border flex items-center justify-center text-sm hover:bg-accent"
                  >+</button>
                </div>
                <button onClick={() => handleDelete(item.id)} className="text-muted-foreground hover:text-destructive ml-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
