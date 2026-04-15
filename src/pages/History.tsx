import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Pencil, X, Check, TrendingUp, TrendingDown } from 'lucide-react';
import { getTransactions, deleteTransaction, updateTransaction, type Transaction } from '@/lib/storage';
import { t } from '@/lib/i18n';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const incomeCategories = ['sales', 'salary', 'other'];
const expenseCategories = ['transport', 'food', 'supplies', 'rent', 'other'];

export default function History() {
  const [transactions, setTransactions] = useState(getTransactions());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { toast } = useToast();

  const handleDelete = (id: string) => {
    deleteTransaction(id);
    setTransactions(getTransactions());
    setDeleteId(null);
    toast({ title: t('deleted'), duration: 2000 });
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditTx({ ...tx });
  };

  const saveEdit = () => {
    if (editTx) {
      updateTransaction(editTx);
      setTransactions(getTransactions());
      setEditingId(null);
      setEditTx(null);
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
              {editingId === tx.id && editTx ? (
                <div className="space-y-2">
                  <Input
                    type="number"
                    value={editTx.amount}
                    onChange={e => setEditTx({ ...editTx, amount: parseFloat(e.target.value) || 0 })}
                    className="h-10"
                  />
                  <Input
                    value={editTx.description}
                    onChange={e => setEditTx({ ...editTx, description: e.target.value })}
                    className="h-10"
                  />
                  <Select value={editTx.category} onValueChange={v => setEditTx({ ...editTx, category: v })}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(editTx.type === 'income' ? incomeCategories : expenseCategories).map(c => (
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
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      tx.type === 'income' ? 'bg-success/10' : 'bg-destructive/10'
                    }`}>
                      {tx.type === 'income'
                        ? <TrendingUp className="w-4 h-4 text-success" />
                        : <TrendingDown className="w-4 h-4 text-destructive" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{tx.description || t(tx.category)}</p>
                      <p className="text-xs text-muted-foreground">{new Date(tx.date).toLocaleDateString()} · {t(tx.category)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-bold text-sm whitespace-nowrap ${tx.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                      {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()} CFA
                    </span>
                    <button onClick={() => startEdit(tx)} className="p-2 text-muted-foreground hover:text-foreground min-h-[44px]">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteId(tx.id)} className="p-2 text-muted-foreground hover:text-destructive min-h-[44px]">
                      <Trash2 className="w-4 h-4" />
                    </button>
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
            <AlertDialogAction onClick={() => deleteId && handleDelete(deleteId)} className="bg-destructive hover:bg-destructive/90">
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
