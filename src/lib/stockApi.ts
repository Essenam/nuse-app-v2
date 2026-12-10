import { supabase } from '@/integrations/supabase/client';
import type { PendingStockSale } from '@/lib/offlineQueue';

export interface Product { id: string; name: string; quantity: number; price: number | null; cost_price: number | null; photo_path: string | null; }

export const LOW_STOCK = 3;
export const isLow = (q: number) => q <= LOW_STOCK;
export const stockTotals = (ps: Pick<Product, 'quantity' | 'price'>[]) => ({
  items: ps.reduce((s, p) => s + p.quantity, 0),
  value: ps.reduce((s, p) => s + p.quantity * (p.price ?? 0), 0),
});

export async function listProducts(userId: string): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('id,name,quantity,price,cost_price,photo_path')
    .eq('user_id', userId).order('name');
  if (error) throw error;
  return (data ?? []).map(p => ({ ...p, price: p.price === null ? null : Number(p.price), cost_price: p.cost_price === null ? null : Number(p.cost_price) }));
}

export async function saveProduct(userId: string, p: Omit<Product, 'id'> & { id?: string }) {
  const row = { user_id: userId, name: p.name.trim().slice(0, 80), quantity: Math.max(0, Math.round(p.quantity)), price: p.price, cost_price: p.cost_price, photo_path: p.photo_path };
  const q = p.id ? supabase.from('products').update(row).eq('id', p.id) : supabase.from('products').insert(row);
  const { error } = await q;
  if (error) throw error;
}

export async function setQuantity(id: string, quantity: number) {
  const { error } = await supabase.from('products').update({ quantity: Math.max(0, quantity) }).eq('id', id);
  if (error) throw error;
}

export async function deleteProduct(id: string) {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

/** Records the sale and lowers stock together. Reusing saleId never counts it twice. */
export async function recordStockSale(sale: PendingStockSale): Promise<number | null> {
  const { data, error } = await supabase.rpc('record_stock_sale', {
    _sale_id: sale.saleId,
    _product_id: sale.productId,
    _qty: Math.max(1, Math.round(sale.qty)),
    _amount: Math.max(0, sale.amount),
    _unit_cost: sale.unitCost,
    _on_credit: sale.onCredit,
    _date: sale.date,
  });
  if (error) throw error;
  return (data as number | null) ?? null;
}

export const saleLabel = (name: string, qty: number) => (qty > 1 ? `${qty} × ${name}` : name);

/** Margin (marge) = selling price − buying price. Not profit: shop costs are not deducted. */
export const unitMargin = (p: Pick<Product, 'price' | 'cost_price'>): number | null =>
  p.price == null || p.cost_price == null ? null : p.price - p.cost_price;

export interface ProductSale { product_id: string; qty: number; amount: number; unit_cost: number | null; on_credit: boolean; date: string }

/** Margin on one sale; null when the buying price is unknown. */
export const saleMargin = (s: Pick<ProductSale, 'amount' | 'qty' | 'unit_cost'>): number | null =>
  s.unit_cost == null ? null : s.amount - s.unit_cost * s.qty;

/** Show the reserved stock immediately while its sale waits in the offline queue. */
export function applyOfflineSale(products: Product[], sale: Pick<PendingStockSale, 'productId' | 'qty'>): Product[] {
  const qty = Math.max(1, Math.round(sale.qty));
  return products.map(p => p.id === sale.productId ? { ...p, quantity: Math.max(0, p.quantity - qty) } : p);
}

export const monthStart = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;

export async function listSalesSince(userId: string, since: string): Promise<ProductSale[]> {
  const { data, error } = await supabase.from('product_sales').select('product_id,qty,amount,unit_cost,on_credit,date')
    .eq('user_id', userId).gte('date', since);
  if (error) throw error;
  return (data ?? []).map(r => ({ ...r, amount: Number(r.amount), unit_cost: r.unit_cost === null ? null : Number(r.unit_cost) }));
}

export interface BestSeller { product_id: string; qty: number; amount: number; margin: number | null }

/** Products ranked by quantity sold (then amount). Margin is summed only from sales with a known buying price. */
export function bestSellers(sales: ProductSale[], limit: number): BestSeller[] {
  const by = new Map<string, BestSeller>();
  for (const s of sales) {
    const b = by.get(s.product_id) ?? { product_id: s.product_id, qty: 0, amount: 0, margin: null };
    b.qty += s.qty; b.amount += s.amount;
    const m = saleMargin(s);
    if (m != null) b.margin = (b.margin ?? 0) + m;
    by.set(s.product_id, b);
  }
  return [...by.values()].sort((a, b) => b.qty - a.qty || b.amount - a.amount).slice(0, limit);
}
