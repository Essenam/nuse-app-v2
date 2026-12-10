import { supabase } from '@/integrations/supabase/client';

export interface Product { id: string; name: string; quantity: number; price: number | null; photo_path: string | null; }

export const LOW_STOCK = 3;
export const isLow = (q: number) => q <= LOW_STOCK;
export const stockTotals = (ps: Pick<Product, 'quantity' | 'price'>[]) => ({
  items: ps.reduce((s, p) => s + p.quantity, 0),
  value: ps.reduce((s, p) => s + p.quantity * (p.price ?? 0), 0),
});

export async function listProducts(userId: string): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('id,name,quantity,price,photo_path')
    .eq('user_id', userId).order('name');
  if (error) throw error;
  return (data ?? []).map(p => ({ ...p, price: p.price === null ? null : Number(p.price) }));
}

export async function saveProduct(userId: string, p: Omit<Product, 'id'> & { id?: string }) {
  const row = { user_id: userId, name: p.name.trim().slice(0, 80), quantity: Math.max(0, Math.round(p.quantity)), price: p.price, photo_path: p.photo_path };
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

/** Lowers the stock of a sold product (never below 0). Returns the new count. */
export async function sellProduct(id: string, qty: number): Promise<number | null> {
  const { data, error } = await supabase.rpc('sell_product', { _product_id: id, _qty: Math.max(1, Math.round(qty)) });
  if (error) throw error;
  return (data as number | null) ?? null;
}

export const saleLabel = (name: string, qty: number) => (qty > 1 ? `${qty} × ${name}` : name);
