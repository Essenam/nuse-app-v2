import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Delete, Plus } from 'lucide-react';

import { CategoryItem } from '@/lib/categories';

import { t } from '@/lib/i18n';

/* -------------------------------------------------------------------------- */
/*  Numeric keypad                                                             */
/* -------------------------------------------------------------------------- */

export function AmountKeypad({
  amount,
  setAmount,
}: {
  amount: string;
  setAmount: (v: string) => void;
}) {
  const handleKey = (key: string) => {
    if (key === 'backspace') setAmount(amount.slice(0, -1));
    else if (key === '000') setAmount(amount + '000');
    else setAmount(amount + key);
  };
  const displayAmount = amount ? parseInt(amount, 10).toLocaleString() : '0';

  return (
    <div className="space-y-3">
      <div className="border border-border rounded-xl py-3 px-4 text-center bg-background">
        <span className="text-2xl font-bold text-primary">{displayAmount} </span>
        <span className="text-base font-semibold text-muted-foreground">CFA</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((k) => (
          <button
            key={k}
            onClick={() => handleKey(k)}
            className="h-12 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors"
          >
            {k}
          </button>
        ))}
        <button
          aria-label={t('ariaEraseDigit')}
          onClick={() => handleKey('backspace')}
          className="h-12 rounded-xl border border-border bg-accent/30 hover:bg-accent active:bg-accent/70 transition-colors flex items-center justify-center"
        >
          <Delete className="w-5 h-5" />
        </button>
        <button
          onClick={() => handleKey('0')}
          className="h-12 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors"
        >
          0
        </button>
        <button
          onClick={() => handleKey('000')}
          className="h-12 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors"
        >
          000
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Category grid                                                              */
/* -------------------------------------------------------------------------- */

export function CategoryGrid({
  items,
  selected,
  onSelect,
  onAdd,
}: {
  items: CategoryItem[];
  selected: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onSelect(item.id === selected ? '' : item.id)}
          className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border-2 transition-all ${
            selected === item.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-card hover:bg-accent/50'
          }`}
        >
          <span className="text-xl">{item.icon}</span>
          <span className="text-[11px] font-medium text-foreground leading-tight text-center">
            {t(item.labelKey)}
          </span>
        </button>
      ))}
      <button
        onClick={onAdd}
        className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border-2 border-dashed border-border bg-card hover:bg-accent/50 transition-all"
      >
        <Plus className="w-5 h-5 text-primary" />
        <span className="text-[11px] font-medium text-foreground leading-tight text-center">
          {t('addCategory')}
        </span>
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Add-category dialog                                                        */
/* -------------------------------------------------------------------------- */

export function AddCategoryDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (icon: string, label: string) => void;
}) {
  const [icon, setIcon] = useState('➕');
  const [label, setLabel] = useState('');
  const emojiOptions = [
    '🛒', '💵', '🎒', '🍞', '🥤', '🚲', '📚', '🧴',
    '🪑', '🧺', '🌽', '🍳', '🧂', '🪙', '🧼', '✨',
  ];
  const submit = () => {
    if (!label.trim()) return;
    onAdd(icon, label.trim());
    setLabel('');
    setIcon('➕');
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('addCategory')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder={t('name')}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={30}
            className="h-12"
          />
          <div>
            <p className="text-xs text-muted-foreground mb-2">{t('iconLabel')}</p>
            <div className="grid grid-cols-8 gap-1">
              {emojiOptions.map((e) => (
                <button
                  key={e}
                  onClick={() => setIcon(e)}
                  className={`h-9 rounded-lg border text-lg ${
                    icon === e ? 'border-primary bg-primary/10' : 'border-border bg-card'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
            {t('cancel')}
          </Button>
          <Button onClick={submit} disabled={!label.trim()} className="flex-1">
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
