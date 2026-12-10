import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';
import { readAllPages } from './pagination';

export type InventoryItem = Tables<'inventory_items'>;
export async function listInventory(userId: string): Promise<InventoryItem[]> {
  return readAllPages((from, to) => supabase.from('inventory_items').select('*').eq('user_id', userId).order('name').order('id').range(from, to));
}
export async function saveInventory(item: TablesInsert<'inventory_items'>): Promise<void> {
  const { error } = await supabase.from('inventory_items').insert(item);
  if (error) throw error;
}
export async function deleteInventory(id: string): Promise<void> {
  const { error } = await supabase.from('inventory_items').delete().eq('id', id);
  if (error) throw error;
}
export async function setInventoryQuantity(id: string, quantity: number): Promise<void> {
  const { error } = await supabase.from('inventory_items').update({ qty: Math.max(0, quantity) }).eq('id', id);
  if (error) throw error;
}

export { listProducts, saveProduct, setQuantity, deleteProduct } from './stockApi';