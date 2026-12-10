import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { uploadPhoto, removePhoto, photoUrls } from '@/lib/photos';
import { errorMessage } from '@/lib/errors';
import { t } from '@/lib/i18n';

/** Profile photo, kept in the private user-photos bucket (signed URL). */
export function useAvatar(userId: string | undefined) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ['avatar', userId],
    enabled: !!userId,
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('avatar_path').eq('id', userId!).maybeSingle();
      const path = data?.avatar_path ?? null;
      return { path, url: path ? (await photoUrls([path]))[path] ?? null : null };
    },
  });

  const set = async (path: string | null) => {
    if (!userId) return;
    const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
    if (error) throw error;
    await removePhoto(data?.path).catch(() => {});
    qc.invalidateQueries({ queryKey: ['avatar', userId] });
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); }
    catch (e: unknown) { toast.error(errorMessage(e) ?? t('genericError')); }
    finally { setBusy(false); }
  };

  return {
    url: data?.url ?? null,
    busy,
    pick: (f: File) => run(async () => { if (userId) await set(await uploadPhoto(userId, 'avatar', f)); }),
    remove: () => run(() => set(null)),
  };
}
