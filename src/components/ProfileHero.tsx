import { useRef, useState } from 'react';
import { Camera, Crown, Pencil, Store, Phone, Flame, NotebookPen, GraduationCap, User } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from '@/hooks/useAuth';
import { useAvatar } from '@/hooks/useAvatar';
import { updateProfile } from '@/lib/api';
import { readShopName, saveShopName } from '@/lib/shopName';
import { errorMessage } from '@/lib/errors';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';

type Props = { streak: number; entries: number; lessons: number };

export default function ProfileHero({ streak, entries, lessons }: Props) {
  const { user, profile, isPro, refreshProfile } = useAuth();
  const { language } = useLanguage();
  const avatar = useAvatar(user?.id);
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [savedShop, setSavedShop] = useState<string | null>(null);
  const shop = savedShop ?? readShopName(user?.id, profile);
  const [name, setName] = useState('');
  const [shopDraft, setShopDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const locale = language === 'en' ? 'en-US' : 'fr-FR';
  const since = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
    : '';
  const displayName = profile?.name || t('friend');
  const initials = displayName.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const openEdit = () => { setName(profile?.name ?? ''); setShopDraft(shop); setEditing(true); };

  async function save() {
    if (!user || saving) return;
    setSaving(true);
    try {
      if (name.trim() && name.trim() !== profile?.name) await updateProfile(user.id, { name: name.trim().slice(0, 80) });
      await saveShopName(user.id, shopDraft);
      await refreshProfile();
      setSavedShop(readShopName(user.id, null));
      toast.success(t('profileSaved'));
      setEditing(false);
    } catch (e: unknown) {
      toast.error(errorMessage(e) ?? t('genericError'));
    } finally { setSaving(false); }
  }

  const photo = (size: string, ring: string) => (
    <button
      type="button"
      onClick={() => fileRef.current?.click()}
      disabled={avatar.busy}
      aria-label={avatar.url ? t('avatarChange') : t('avatarAdd')}
      className={`relative ${size} rounded-full ${ring} shadow-xl shrink-0`}
    >
      <span className="block w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-[hsl(var(--rose))] to-[hsl(var(--plum))] flex items-center justify-center text-white">
        {avatar.url
          ? <img src={avatar.url} alt="" className="w-full h-full object-cover" />
          : <span className="text-3xl font-black tracking-tight">{initials || <User className="w-10 h-10" />}</span>}
      </span>
      <span className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-[hsl(var(--gold))] text-[hsl(var(--primary))] border-2 border-white flex items-center justify-center shadow">
        <Camera className="w-4 h-4" />
      </span>
      {avatar.busy && <span className="absolute inset-0 rounded-full bg-black/40 animate-pulse" />}
    </button>
  );

  return (
    <>
      <section className="rounded-3xl overflow-hidden shadow-lg mb-4 bg-card">
        <div className="nuse-hero h-28 relative">
          {isPro && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[hsl(var(--gold))] text-[hsl(var(--primary))] px-2.5 py-1 text-xs font-extrabold shadow">
              <Crown className="w-3.5 h-3.5" /> {t('profilePro')}
            </span>
          )}
          <Button size="sm" variant="secondary" onClick={openEdit} className="absolute top-3 right-3 h-9 gap-1.5 rounded-full bg-white/20 text-white hover:bg-white/30 border-0 backdrop-blur-sm">
            <Pencil className="w-4 h-4" /> {t('profileEdit')}
          </Button>
        </div>

        <div className="px-5 pb-5 -mt-12">
          {photo('w-24 h-24', 'ring-4 ring-card')}
          <h2 className="mt-3 text-2xl font-extrabold leading-tight break-words">{displayName}</h2>

          {shop ? (
            <p className="mt-1 inline-flex items-center gap-1.5 text-base font-semibold text-[hsl(var(--plum))]">
              <Store className="w-4 h-4" /> {shop}
            </p>
          ) : (
            <button onClick={openEdit} className="mt-2 inline-flex items-center gap-1.5 rounded-full border-2 border-dashed border-[hsl(var(--rose))]/60 px-3 py-1 text-sm font-semibold text-[hsl(var(--rose))]">
              <Store className="w-4 h-4" /> {t('profileAddShop')}
            </button>
          )}

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {profile?.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {profile.phone}</span>}
            {since && <span>{t('profileMemberSince', { date: since })}</span>}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat icon={<Flame className="w-4 h-4" />} tone="coral" value={streak} label={t('profileStatStreak')} />
            <Stat icon={<NotebookPen className="w-4 h-4" />} tone="teal" value={entries} label={t('profileStatEntries')} />
            <Stat icon={<GraduationCap className="w-4 h-4" />} tone="gold" value={lessons} label={t('profileStatLessons')} />
          </div>
        </div>
      </section>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) avatar.pick(f); e.target.value = ''; }} />

      <Sheet open={editing} onOpenChange={setEditing}>
        <SheetContent side="bottom" className="rounded-t-3xl max-h-[92vh] overflow-y-auto">
          <SheetHeader><SheetTitle className="text-xl">{t('profileTitle')}</SheetTitle></SheetHeader>
          <div className="mt-4 flex flex-col items-center gap-2">
            {photo('w-28 h-28', 'ring-4 ring-[hsl(var(--rose))]/30')}
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" disabled={avatar.busy} onClick={() => fileRef.current?.click()}>{avatar.url ? t('avatarChange') : t('avatarAdd')}</Button>
              {avatar.url && <Button variant="ghost" size="sm" disabled={avatar.busy} className="text-muted-foreground" onClick={avatar.remove}>{t('avatarRemove')}</Button>}
            </div>
          </div>
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="pf-name" className="text-sm font-semibold">{t('profileName')}</label>
              <Input id="pf-name" value={name} maxLength={80} onChange={e => setName(e.target.value)} className="h-12 mt-1 text-base" />
            </div>
            <div>
              <label htmlFor="pf-shop" className="text-sm font-semibold flex items-center gap-2">
                <Store className="w-4 h-4 text-[hsl(var(--plum))]" /> {t('profileShop')}
                <span className="text-xs font-normal text-muted-foreground">· {t('profileShopOptional')}</span>
              </label>
              <Input id="pf-shop" value={shopDraft} maxLength={60} placeholder={t('profileShopPlaceholder')} onChange={e => setShopDraft(e.target.value)} className="h-12 mt-1 text-base" />
              <p className="text-xs text-muted-foreground mt-1">{t('profileShopHint')}</p>
            </div>
            <Button onClick={save} disabled={saving || !name.trim()} className="nuse-cta w-full h-14 text-base font-extrabold rounded-2xl">
              {t('save')}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function Stat({ icon, value, label, tone }: { icon: React.ReactNode; value: number; label: string; tone: 'coral' | 'teal' | 'gold' }) {
  return (
    <div className={`rounded-2xl tile-${tone} px-2 py-2.5 text-center`}>
      <span className="nuse-tile-icon !w-7 !h-7 !rounded-lg !text-sm mx-auto">{icon}</span>
      <p className="text-xl font-black leading-none mt-1.5">{value}</p>
      <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">{label}</p>
    </div>
  );
}
