import { errorMessage } from '@/lib/errors';
import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { uploadPhoto, removePhoto, photoUrls } from '@/lib/photos';

export default function AvatarPicker({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ['avatar', userId],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('avatar_path').eq('id', userId).maybeSingle();
      const path = data?.avatar_path ?? null;
      return { path, url: path ? (await photoUrls([path]))[path] ?? null : null };
    },
  });
  const set = async (path: string | null) => {
    const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
    if (error) throw error;
    await removePhoto(data?.path).catch(() => {});
    qc.invalidateQueries({ queryKey: ['avatar', userId] });
  };
  const pick = async (f: File) => {
    setBusy(true);
    try { await set(await uploadPhoto(userId, 'avatar', f)); }
    catch (e: unknown) { toast.error(errorMessage(e) ?? t('genericError')); }
    finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col items-center gap-2 mb-2">
      <button type="button" aria-label={data?.url ? t('avatarChange') : t('avatarAdd')} onClick={() => ref.current?.click()} disabled={busy} className="relative w-24 h-24 rounded-full bg-primary/10 border-4 border-card shadow overflow-hidden flex items-center justify-center">
        {data?.url ? <img src={data.url} alt="" className="w-full h-full object-cover" /> : <User className="w-10 h-10 text-primary" />}
        <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center"><Camera className="w-4 h-4" /></span>
      </button>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ''; }} />
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => ref.current?.click()}>{data?.url ? t('avatarChange') : t('avatarAdd')}</Button>
        {data?.url && <Button variant="ghost" size="sm" disabled={busy} className="text-muted-foreground" onClick={() => set(null).catch(() => {})}>{t('avatarRemove')}</Button>}
      </div>
    </div>
  );
}
