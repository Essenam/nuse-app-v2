

import type { QueryClient } from '@tanstack/react-query';
type ToastFn = ReturnType<typeof useToast>['toast'];

import { useState } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Trash2, Plus } from 'lucide-react';

import { getCustomCategories, addCustomCategory, deleteCustomCategory } from '@/lib/api';

import { t } from '@/lib/i18n';

import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function CategoriesTab({ queryClient, toast, isSuperAdmin }: { queryClient: QueryClient; toast: ToastFn; isSuperAdmin: boolean }) {
  const [catType, setCatType] = useState<string>('business_type');
  const [newId, setNewId] = useState('');
  const [newIcon, setNewIcon] = useState('');
  const [newLabel, setNewLabel] = useState('');

  const { data: categories = [] } = useQuery({ queryKey: ['admin-categories'], queryFn: getCustomCategories });

  const filtered = categories.filter(c => c.type === catType);

  const handleAdd = async () => {
    if (!newId || !newLabel) return;
    await addCustomCategory({
      type: catType,
      category_id: newId.trim(),
      icon: newIcon || '➕',
      label_key: newLabel.trim(),
      sort_order: filtered.length,
    });
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    setNewId(''); setNewIcon(''); setNewLabel('');
    toast({ title: 'Category added!', duration: 2000 });
  };

  const handleDelete = async (id: string) => {
    await deleteCustomCategory(id);
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    toast({ title: t('deleted'), duration: 2000 });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {['business_type', 'income', 'expense', 'work_location'].map(ct => (
          <Button key={ct} variant={catType === ct ? 'default' : 'outline'} size="sm" onClick={() => setCatType(ct)}>
            {ct.replace('_', ' ')}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Plus className="w-4 h-4" /> {t('addCategory')}</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input placeholder="ID (e.g. crafts)" value={newId} onChange={e => setNewId(e.target.value)} className="h-10" />
            <Input placeholder="Icon (emoji)" value={newIcon} onChange={e => setNewIcon(e.target.value)} className="h-10 w-20" />
            <Input placeholder="Display label (e.g. Crafts)" value={newLabel} onChange={e => setNewLabel(e.target.value)} className="h-10" />
            <Button onClick={handleAdd} className="h-10">{t('addCategory')}</Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {filtered.map(c => (
          <Card key={c.id}>
            <CardContent className="py-3 px-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{c.icon}</span>
                <div>
                  <p className="font-medium text-sm">{c.label_key}</p>
                  <p className="text-xs text-muted-foreground">{c.category_id}</p>
                </div>
              </div>
              {isSuperAdmin && (
                <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No custom categories yet</p>}
      </div>
    </div>
  );
}
