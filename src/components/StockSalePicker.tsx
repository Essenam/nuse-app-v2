import { useQuery } from '@tanstack/react-query';
import { Minus, Package, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { listProducts } from '@/lib/inventoryApi';
import type { Product } from '@/lib/stockApi';
import { photoUrls } from '@/lib/photos';
import { useNavModules } from '@/lib/navPrefs';

export interface StockPick { product: Product; qty: number }

export default function StockSalePicker({ userId, value, onChange }: { userId: string; value: StockPick | null; onChange: (v: StockPick | null) => void }) {
  const { stock } = useNavModules();
  const { data: products = [] } = useQuery({ queryKey: ['products', userId], queryFn: () => listProducts(userId), enabled: stock });
  const paths = products.map(p => p.photo_path).filter(Boolean) as string[];
  const { data: urls = {} } = useQuery({ queryKey: ['product-photos', paths.join(',')], queryFn: () => photoUrls(paths), enabled: paths.length > 0, staleTime: 3600_000 });
  if (!stock || products.length === 0) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">📦 {t('stockWhichSold')}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {products.map(p => {
          const on = value?.product.id === p.id;
          return (
            <button key={p.id} type="button" disabled={p.quantity === 0}
              onClick={() => onChange(on ? null : { product: p, qty: 1 })}
              className={`shrink-0 w-20 rounded-xl border-2 overflow-hidden text-left disabled:opacity-40 ${on ? 'border-primary' : 'border-border'}`}>
              <span className="block h-14 bg-muted relative">
                {p.photo_path && urls[p.photo_path] ? <img src={urls[p.photo_path]} alt="" className="w-full h-full object-cover" /> : <Package className="w-6 h-6 text-muted-foreground absolute inset-0 m-auto" />}
              </span>
              <span className="block px-1 py-0.5 text-[11px] font-medium truncate">{p.name}</span>
              <span className="block px-1 pb-1 text-[10px] text-muted-foreground">{p.quantity === 0 ? t('stockOut') : fill(t('stockLeft'), p.quantity)}</span>
            </button>
          );
        })}
      </div>
      {value && (
        <div className="flex items-center justify-between rounded-xl bg-primary/5 px-3 py-2">
          <span className="text-sm">{t('stockHowMany')}</span>
          <div className="flex items-center gap-3">
            <Button type="button" size="icon" variant="outline" className="h-10 w-10" disabled={value.qty <= 1} onClick={() => onChange({ ...value, qty: value.qty - 1 })} aria-label="-1"><Minus className="w-4 h-4" /></Button>
            <span className="text-lg font-bold w-6 text-center">{value.qty}</span>
            <Button type="button" size="icon" variant="outline" className="h-10 w-10" disabled={value.qty >= value.product.quantity} onClick={() => onChange({ ...value, qty: value.qty + 1 })} aria-label="+1"><Plus className="w-4 h-4" /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
const fill = (s: string, n: number) => s.replace('{n}', String(n));
