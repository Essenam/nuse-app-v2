import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Pencil, X, Check, TrendingUp, TrendingDown, CloudUpload } from 'lucide-react';
import { getTransactions, updateTransaction, deleteTransaction } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { t, catLabel } from '@/lib/i18n';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getQueue, subscribeQueue, isPending } from '@/lib/offlineQueue';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const incomeCats = ['sales', 'salary', 'gift', 'other'];
const expenseCats = ['transport', 'food', 'supplies', 'rent', 'phone_bill', 'other'];

export default function History() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<{ amount: number; description: string; category: string; type: string } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: () => getTransactions(user!.id),
    enabled: !!user,
  });

  const handleDelete = async (id: string) => {
    if (isPending(id)) {
      const { removeFromQueue } = await import('@/lib/offlineQueue');
      await removeFromQueue(id);
    } else {
      await deleteTransaction(id);
    }
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    setDeleteId(null);
    toast({ title: t('deleted'), duration: 2000 });
  };

  const startEdit = (tx: any) => {
    setEditingId(tx.id);
    setEditData({ amount: Number(tx.amount), description: tx.description || '', category: tx.category || 'other', type: tx.type });
  };

  const saveEdit = async () => {
    if (editData && editingId) {
      await updateTransaction(editingId, { amount: editData.amount, description: editData.description, category: editData.category });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setEditingId(null);
      setEditData(null);
    }
  };

  if (transactions.length === 0) {
    return (
      <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
        <h1 className="text-xl font-bold mb-4">{t('history')}</h1>
        <p className="text-muted-foreground text-center mt-12">{t('noTransactions')}</p>
      </div>
    );
  }

  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">{t('history')}</h1>
      <div className="space-y-2">
        {transactions.map(tx => (
          <Card key={tx.id}>
            <CardContent className="py-3 px-4">
              {editingId === tx.id && editData ? (
                <div className="space-y-2">
                  <Input type="number" value={editData.amount} onChange={e => setEditData({ ...editData, amount: parseFloat(e.target.value) || 0 })} className="h-10" />
                  <Input value={editData.description} onChange={e => setEditData({ ...editData, description: e.target.value })} className="h-10" />
                  <Select value={editData.category} onValueChange={v => setEditData({ ...editData, category: v })}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(editData.type === 'income' ? incomeCats : expenseCats).map(c => (
                        <SelectItem key={c} value={c}>{t(c)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveEdit} className="gap-1"><Check className="w-4 h-4" />{t('save')}</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="gap-1"><X className="w-4 h-4" />{t('cancel')}</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-success/10' : 'bg-destructive/10'}`}>
                      {tx.type === 'income' ? <TrendingUp className="w-4 h-4 text-success" /> : <TrendingDown className="w-4 h-4 text-destructive" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate flex items-center gap-1.5">
                        {(tx.description || '').trim()
                          || (tx.category && tx.category !== 'other'
                            ? catLabel(tx.category)
                            : `${t(tx.type)} ${new Date(tx.date).toLocaleDateString()}`)}
                        {isPending(tx.id) && (
                          <span title={t('pendingTx')} className="inline-flex items-center text-primary">
                            <CloudUpload className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString()}
                        {tx.category && tx.category !== 'other' ? ` · ${catLabel(tx.category)}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-bold text-sm whitespace-nowrap ${tx.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                      {tx.type === 'income' ? '+' : '-'}{Number(tx.amount).toLocaleString()} CFA
                    </span>
                    {!isPending(tx.id) && (
                      <button onClick={() => startEdit(tx)} className="p-2 text-muted-foreground hover:text-foreground min-h-[44px]"><Pencil className="w-4 h-4" /></button>
                    )}
                    <button onClick={() => setDeleteId(tx.id)} className="p-2 text-muted-foreground hover:text-destructive min-h-[44px]"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('delete')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmDelete')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && handleDelete(deleteId)} className="bg-destructive hover:bg-destructive/90">{t('delete')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
