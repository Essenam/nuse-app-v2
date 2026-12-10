// Private photos (products, profile picture) in the user's own folder.
import { supabase } from '@/integrations/supabase/client';

const BUCKET = 'user-photos';

async function shrink(file: File, max = 800): Promise<Blob> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('image'))), 'image/jpeg', 0.82));
}

export async function uploadPhoto(userId: string, folder: 'products' | 'avatar', file: File): Promise<string> {
  const blob = await shrink(file);
  const path = `${userId}/${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

export async function removePhoto(path?: string | null) {
  if (path) await supabase.storage.from(BUCKET).remove([path]);
}

export async function photoUrls(paths: string[]): Promise<Record<string, string>> {
  const list = paths.filter(Boolean);
  if (!list.length) return {};
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(list, 60 * 60 * 24);
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}
