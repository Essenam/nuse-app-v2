import { errorMessage } from '@/lib/errors';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Camera, Minus, Plus, Trash2, Package } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { listProducts, saveProduct, setQuantity, deleteProduct } from '@/lib/inventoryApi';
import { stockTotals, isLow, unitMargin, listSalesSince, bestSellers, monthStart, type Product } from '@/lib/stockApi';
import { uploadPhoto, removePhoto, photoUrls } from '@/lib/photos';

const fmt = (n: number) => n.toLocaleString('fr-FR');
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
type Form = { id?: string; name: string; quantity: string; price: string; cost: string; photo_path: string | null; file?: File; preview?: string };
const empty: Form = { name: '', quantity: '', price: '', cost: '', photo_path: null };

export default function Stock() {
  useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: products = [], isLoading } = useQuery({ queryKey: ['products', user?.id], queryFn: () => listProducts(user!.id), enabled: !!user });
  const paths = products.map(p => p.photo_path).filter(Boolean) as string[];
  const { data: urls = {} } = useQuery({ queryKey: ['product-photos', paths.join(',')], queryFn: () => photoUrls(paths), enabled: paths.length > 0, staleTime: 1000 * 60 * 60 });
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['products', user?.id] });
  const totals = stockTotals(products);
  const since = monthStart();
  const { data: sales = [] } = useQuery({ queryKey: ['product-sales', user?.id, since], queryFn: () => listSalesSince(user!.id, since), enabled: !!user });
  const best = bestSellers(sales, 3).map(b => ({ ...b, product: products.find(p => p.id === b.product_id) })).filter(b => b.product);
  const num = (v: string) => (v ? Number(v.replace(/\D/g, '')) : null);
  const formMargin = form ? unitMargin({ price: num(form.price), cost_price: num(form.cost) }) : null;

  const openEdit = (p?: Product) => setForm(p ? { id: p.id, name: p.name, quantity: String(p.quantity), price: p.price == null ? '' : String(p.price), cost: p.cost_price == null ? '' : String(p.cost_price), photo_path: p.photo_path, preview: p.photo_path ? urls[p.photo_path] : undefined } : { ...empty });

  const save = async () => {
    if (!user || !form || !form.name.trim()) return;
    setBusy(true);
    try {
      let photo_path = form.photo_path;
      if (form.file) {
        photo_path = await uploadPhoto(user.id, 'products', form.file);
        if (form.photo_path) await removePhoto(form.photo_path).catch(() => {});
      }
      await saveProduct(user.id, { id: form.id, name: form.name, quantity: Number(form.quantity.replace(/\D/g, '')) || 0, price: num(form.price), cost_price: num(form.cost), photo_path });
      toast.success(t('stockSaved'));
      setForm(null); refresh();
    } catch (e: unknown) { toast.error(errorMessage(e) ?? t('genericError')); }
    finally { setBusy(false); }
  };

  const bump = async (p: Product, d: number) => {
    const q = Math.max(0, p.quantity + d);
    qc.setQueryData<Product[]>(['products', user?.id], old => old?.map(x => x.id === p.id ? { ...x, quantity: q } : x));
    try { await setQuantity(p.id, q); } catch (e: unknown) { toast.error(errorMessage(e) ?? t('genericError')); refresh(); }
  };

  const remove = async () => {
    if (!form?.id || !confirm(t('stockDelete'))) return;
    setBusy(true);
    try { await deleteProduct(form.id); await removePhoto(form.photo_path).catch(() => {}); setForm(null); refresh(); }
    catch (e: unknown) { toast.error(errorMessage(e) ?? t('genericError')); }
    finally { setBusy(false); }
  };

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto">
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/home')} aria-label="back"><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-xl font-bold">📦 {t('stockTitle')}</h1>
      </div>

      <Card className="mb-4 bg-primary text-primary-foreground border-0"><CardContent className="pt-5 pb-5">
        <p className="text-2xl font-bold">{fill(t('stockItems'), { n: fmt(totals.items) })}</p>
        {totals.value > 0 && <p className="text-sm opacity-90 mt-1">{fill(t('stockValue'), { amount: fmt(totals.value) })}</p>}
      </CardContent></Card>

      {best.length > 0 && (
        <Card className="mb-4"><CardContent className="pt-4 pb-4 space-y-2">
          <p className="font-semibold">⭐ {t('stockBestTitle')}</p>
          {best.map((b, i) => (
            <div key={b.product_id} className="flex items-center justify-between text-sm">
              <span className="truncate">{i + 1}. {b.product!.name}</span>
              <span className="text-right text-muted-foreground shrink-0 ml-2">
                {fill(t('stockBestLine'), { n: fmt(b.qty), amount: fmt(b.amount) })}
                {b.margin != null && <span className="block text-xs text-primary">{fill(t('stockBestMargin'), { amount: fmt(b.margin) })}</span>}
              </span>
            </div>
          ))}
        </CardContent></Card>
      )}

      <Button onClick={() => openEdit()} className="w-full h-12 text-base font-semibold mb-4"><Plus className="w-5 h-5 mr-1" /> {t('stockAdd')}</Button>

      {!isLoading && products.length === 0 && <p className="text-center text-muted-foreground py-8">{t('stockEmpty')}</p>}

      <div className="grid grid-cols-2 gap-3">
        {products.map(p => (
          <Card key={p.id} className="overflow-hidden">
            <button aria-label={`${t('stockEdit')} : ${p.name}`} onClick={() => openEdit(p)} className="block w-full aspect-square bg-muted relative">
              {p.photo_path && urls[p.photo_path]
                ? <img src={urls[p.photo_path]} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                : <Package className="w-10 h-10 text-muted-foreground absolute inset-0 m-auto" />}
              {isLow(p.quantity) && (
                <span className={`absolute top-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-full ${p.quantity === 0 ? 'bg-destructive text-destructive-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                  {p.quantity === 0 ? t('stockOut') : t('stockLow')}
                </span>
              )}
            </button>
            <CardContent className="p-2">
              <p className="font-semibold text-sm truncate">{p.name}</p>
              {p.price != null && <p className="text-xs text-muted-foreground">{fmt(p.price)} CFA</p>}
              {unitMargin(p) != null && <p className="text-xs text-primary">{fill(t('stockMarginEach'), { amount: fmt(unitMargin(p)!) })}</p>}
              <div className="flex items-center justify-between mt-2">
                <Button size="icon" variant="outline" className="h-10 w-10" onClick={() => bump(p, -1)} disabled={p.quantity === 0} aria-label="-1"><Minus className="w-4 h-4" /></Button>
                <span className="text-lg font-bold">{p.quantity}</span>
                <Button size="icon" variant="outline" className="h-10 w-10" onClick={() => bump(p, 1)} aria-label="+1"><Plus className="w-4 h-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!form} onOpenChange={o => !o && setForm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{form?.id ? t('stockEdit') : t('stockAdd')}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <button type="button" onClick={() => fileRef.current?.click()} className="w-full aspect-video rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 flex flex-col items-center justify-center overflow-hidden">
                {form.preview ? <img src={form.preview} alt="" className="w-full h-full object-cover" />
                  : <><Camera className="w-8 h-8 text-primary" /><span className="text-sm font-medium mt-1">{t('stockPhoto')}</span></>}
              </button>
              {form.preview && <Button variant="ghost" size="sm" className="w-full" onClick={() => fileRef.current?.click()}>{t('stockPhotoChange')}</Button>}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => {
                const f = e.target.files?.[0]; if (f) setForm({ ...form, file: f, preview: URL.createObjectURL(f) }); e.target.value = '';
              }} />
              <Input aria-label={t('stockName')} placeholder={t('stockName')} value={form.name} maxLength={80} onChange={e => setForm({ ...form, name: e.target.value })} className="h-12" />
              <Input aria-label={t('stockQty')} placeholder={t('stockQty')} inputMode="numeric" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className="h-12" />
              <Input aria-label={t('stockPrice')} placeholder={t('stockPrice')} inputMode="numeric" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="h-12" />
              <Input aria-label={t('stockCost')} placeholder={t('stockCost')} inputMode="numeric" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} className="h-12" />
              {formMargin != null && <p className="text-sm font-medium text-primary">{fill(t('stockMarginEach'), { amount: fmt(formMargin) })}</p>}
              {form.cost && <p className="text-xs text-muted-foreground">{t('stockMarginHint')}</p>}
              <Button onClick={save} disabled={busy || !form.name.trim()} className="w-full h-12 font-semibold">{t('save')}</Button>
              {form.id && <Button variant="ghost" onClick={remove} disabled={busy} className="w-full text-destructive"><Trash2 className="w-4 h-4 mr-1" /> {t('stockDelete').replace('?', '').trim()}</Button>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
