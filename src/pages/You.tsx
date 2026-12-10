import { errorMessage } from '@/lib/errors';
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useNavModules, setModuleEnabled } from '@/lib/navPrefs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LogOut, Download, User, Globe, Wallet, Plus, Trash2, TrendingUp, ChevronRight, Volume2, Megaphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { updateProfile, getTransactions, getTransactionOverview, getLessonProgress, getCustomCategories } from '@/lib/api';
import { generateUserReportPdf } from '@/lib/userReportPdf';
import { generateUserReportXlsx } from '@/lib/userReportXlsx';
import { listSelfDeclaredLoans, addSelfDeclaredLoan, deleteSelfDeclaredLoan } from '@/lib/mfiApi';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { AchievementsCard } from '@/components/AchievementsCard';
import AvatarPicker from '@/components/AvatarPicker';
import { WhatsAppHelpButton } from '@/components/WhatsAppHelpButton';
import {
  getAudioGuideEnabled, setAudioGuideEnabled,
  getAudioGuideLanguage, setAudioGuideLanguage,
  AUDIO_LANGUAGES,
} from '@/lib/voiceSettings';
import { getTalkBack, setTalkBack, talk, canTalk } from '@/lib/talkBack';
import { deleteMyAccount } from '@/lib/pilotAuth';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function You() {
  const { language, changeLanguage } = useLanguage();
  const navMods = useNavModules();
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [name, setName] = useState(profile?.name || '');
  const [lang, setLang] = useState<'en' | 'fr'>(language as 'en' | 'fr');
  const [saved, setSaved] = useState(false);
  const [talkOn, setTalkOn] = useState(() => getTalkBack(user?.id));
  const [audioEnabled, setAudioEnabled] = useState(() => getAudioGuideEnabled(user?.id));
  const [audioLang, setAudioLang] = useState(() => getAudioGuideLanguage(user?.id));

  // Self-declared loan form state
  const [showAddLoan, setShowAddLoan] = useState(false);
  const [lenderName, setLenderName] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanTerm, setLoanTerm] = useState('');
  const [loanMonthly, setLoanMonthly] = useState('');
  const [loanBusy, setLoanBusy] = useState(false);

  // Account deletion state
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id, 'overview'],
    queryFn: () => getTransactionOverview(user!.id),
    enabled: !!user,
  });
  const { data: lessonProgress = [] } = useQuery({
    queryKey: ['lessonProgress', user?.id],
    queryFn: () => getLessonProgress(user!.id),
    enabled: !!user,
  });
  const { data: selfLoans = [] } = useQuery({
    queryKey: ['self-loans', user?.id],
    queryFn: () => listSelfDeclaredLoans(user!.id),
    enabled: !!user,
  });

  const handleSave = async () => {
    if (!user) return;
    await updateProfile(user.id, { name: name.trim(), language: lang });
    changeLanguage(lang);
    await refreshProfile();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const fetchExportData = async () => {
    if (!user) return null;
    const [txs, customCats] = await Promise.all([getTransactions(user.id), getCustomCategories()]);
    const customCategoryLabels: Record<string, string> = {};
    for (const cat of customCats) customCategoryLabels[cat.category_id] = cat.label_key;
    const displayName = profile?.name || profile?.phone || (lang === 'fr' ? 'Mon commerce' : 'My business');
    return { txs, customCategoryLabels, displayName };
  };

  const handleExportPdf = async () => {
    const d = await fetchExportData();
    if (!d) return;
    generateUserReportPdf(d.displayName, d.txs, d.customCategoryLabels, lang);
  };

  const handleExportXlsx = async () => {
    const d = await fetchExportData();
    if (!d) return;
    generateUserReportXlsx(d.displayName, d.txs, d.customCategoryLabels, lang);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleAddLoan = async () => {
    if (!user) return;
    if (!lenderName.trim() || !(Number(loanAmount) > 0)) {
      toast({ title: t('loanRequiredError'), variant: 'destructive' });
      return;
    }
    setLoanBusy(true);
    try {
      await addSelfDeclaredLoan({
        user_id: user.id,
        lender_name: lenderName.trim().slice(0, 120),
        amount: Number(loanAmount),
        term_months: loanTerm ? Number(loanTerm) : null,
        monthly_payment: loanMonthly ? Number(loanMonthly) : null,
        started_on: null,
        notes: null,
      });
      toast({ title: t('loanAddedSuccess') });
      setLenderName(''); setLoanAmount(''); setLoanTerm(''); setLoanMonthly('');
      setShowAddLoan(false);
      qc.invalidateQueries({ queryKey: ['self-loans', user.id] });
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? t('genericError'), variant: 'destructive' });
    } finally {
      setLoanBusy(false);
    }
  };

  const handleDeleteLoan = async (id: string) => {
    try {
      await deleteSelfDeclaredLoan(id);
      qc.invalidateQueries({ queryKey: ['self-loans', user?.id] });
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? t('genericError'), variant: 'destructive' });
    }
  };

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">{t('settings')}</h1>

      {user && <AvatarPicker userId={user.id} />}

      <AchievementsCard transactions={transactions} lessonProgress={lessonProgress} />

      <WhatsAppHelpButton className="mb-4" />

      <Card className="mb-4"><CardContent className="pt-4 space-y-2">
        <p className="font-semibold">{t('navModulesTitle')}</p>
        <p className="text-xs text-muted-foreground">{t('navModulesSub')}</p>
        <label className="flex items-center justify-between min-h-12"><span className="text-sm font-medium">{t('navShowSavings')}</span>
          <Switch checked={navMods.savings} onCheckedChange={v => setModuleEnabled('savings', v)} /></label>
        <label className="flex items-center justify-between min-h-12"><span className="text-sm font-medium">{t('navShowLoans')}</span>
          <Switch checked={navMods.loans} onCheckedChange={v => setModuleEnabled('loans', v)} /></label>
        <label className="flex items-center justify-between min-h-12"><span className="text-sm font-medium">{t('stockToggle')}</span>
          <Switch checked={navMods.stock} onCheckedChange={v => setModuleEnabled('stock', v)} /></label>
      </CardContent></Card>

      {/* Financial Opportunities — entry point now that Loans is off the nav */}
      <Card
        className="mb-4 cursor-pointer hover:shadow-md transition-shadow overflow-hidden"
        onClick={() => navigate('/loans')}
      >
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-0.5">
                {t('financialOpportunities')}
              </p>
              <p className="text-sm font-medium text-foreground">{t('financialOpportunitiesDesc')}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          </div>
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardContent className="pt-4 space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><User className="w-4 h-4" /> {t('name')}</label>
            <Input aria-label={t('name')} value={name} onChange={e => setName(e.target.value)} className="h-12 mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Globe className="w-4 h-4" /> {t('language')}</label>
            <Select value={lang} onValueChange={(v) => setLang(v as 'en' | 'fr')}>
              <SelectTrigger className="h-12 mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSave} className="w-full h-12 text-base font-semibold">
            {saved ? t('savedConfirm') : t('save')}
          </Button>
        </CardContent>
      </Card>

      {/* Talking app */}
      <Card className="mb-4">
        <CardContent className="pt-4">
          <div className="flex items-start gap-3">
            <Megaphone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium">{t('talkBack')}</label>
                <Switch
                  aria-label={t('talkBack')}
                  checked={talkOn}
                  onCheckedChange={(v) => {
                    if (!user) return;
                    setTalkOn(v);
                    setTalkBack(user.id, v);
                    if (v) talk(user.id, 'talkSale', { amount: '2500' });
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">{canTalk() ? t('talkBackDesc') : t('talkBackUnsupported')}</p>
              {talkOn && canTalk() && (
                <Button variant="outline" size="sm" className="mt-2 h-9 gap-1" onClick={() => talk(user?.id, 'talkSale', { amount: '2500' })}>
                  <Volume2 className="w-4 h-4" /> {t('talkBackTest')}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audio Guide */}
      <Card className="mb-4">
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-start gap-3">
            <Volume2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium">{t('audioGuide')}</label>
                <Switch
                  aria-label={t('audioGuide')}
                  checked={audioEnabled}
                  onCheckedChange={(v) => {
                    if (!user) return;
                    setAudioEnabled(v);
                    setAudioGuideEnabled(user.id, v);
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">{t('audioGuideDesc')}</p>
            </div>
          </div>

          {audioEnabled && (
            <div className="pl-8 space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t('audioLanguage')}</label>
              <Select
                value={audioLang}
                onValueChange={(v) => {
                  if (!user) return;
                  setAudioLang(v);
                  setAudioGuideLanguage(user.id, v);
                }}
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AUDIO_LANGUAGES.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">{t('audioGuideComingSoon')}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Help improve Ewe recognition — hidden until voice contribution flow is ready */}

      <Card className="mb-4">
        <CardContent className="pt-4 space-y-2">
          <Button onClick={handleExportPdf} variant="outline" className="w-full h-12 text-base gap-2">
            <Download className="w-5 h-5" />PDF
          </Button>
          <Button onClick={handleExportXlsx} variant="outline" className="w-full h-12 text-base gap-2">
            <Download className="w-5 h-5" />Excel (.xlsx)
          </Button>
        </CardContent>
      </Card>

      <Button onClick={handleLogout} variant="outline" className="w-full h-12 text-base font-semibold text-destructive border-destructive/30 hover:bg-destructive/10 gap-2">
        <LogOut className="w-5 h-5" />{t('logout')}
      </Button>

      {/* My account — self-service deletion */}
      <Card className="mt-4 border-destructive/30">
        <CardContent className="pt-4 space-y-2">
          <h3 className="text-sm font-semibold text-destructive">{t('dangerZone')}</h3>
          <p className="text-xs text-muted-foreground">{t('deleteMyAccountDesc')}</p>
          <Button
            variant="outline"
            onClick={() => setConfirmDelete(true)}
            className="w-full h-11 text-sm text-destructive border-destructive/30 hover:bg-destructive/10 gap-2"
          >
            <Trash2 className="w-4 h-4" />{t('deleteMyAccount')}
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={confirmDelete} onOpenChange={(o) => !o && !deleting && setConfirmDelete(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteMyAccountConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteMyAccountConfirmBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={async (e) => {
                e.preventDefault();
                setDeleting(true);
                try {
                  await deleteMyAccount();
                  await supabase.auth.signOut();
                  window.location.replace('/');
                } catch (err: unknown) {
                  toast({ title: t('deleteMyAccountFailed'), variant: 'destructive' });
                  setDeleting(false);
                  setConfirmDelete(false);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? '…' : t('deleteMyAccountConfirmAction')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
