import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LogOut, Download, User, Globe, Mic, Wallet, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { updateProfile, getTransactions, getLessonProgress } from '@/lib/api';
import { listSelfDeclaredLoans, addSelfDeclaredLoan, deleteSelfDeclaredLoan } from '@/lib/mfiApi';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { AchievementsCard } from '@/components/AchievementsCard';
import { getHelpImproveEwe, setHelpImproveEwe } from '@/lib/voiceSettings';

export default function You() {
  const { language, changeLanguage } = useLanguage();
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [name, setName] = useState(profile?.name || '');
  const [lang, setLang] = useState<'en' | 'fr' | 'ewe'>(language);
  const [saved, setSaved] = useState(false);
  const [helpEwe, setHelpEwe] = useState(() => getHelpImproveEwe(user?.id));

  // Self-declared loan form state
  const [showAddLoan, setShowAddLoan] = useState(false);
  const [lenderName, setLenderName] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanTerm, setLoanTerm] = useState('');
  const [loanMonthly, setLoanMonthly] = useState('');
  const [loanBusy, setLoanBusy] = useState(false);

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: () => getTransactions(user!.id),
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
    changeLanguage(lang as 'en' | 'fr' | 'ewe');
    await refreshProfile();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExport = async () => {
    if (!user) return;
    const txs = await getTransactions(user.id);
    const header = 'Date,Type,Category,Amount (CFA),Description\n';
    const rows = txs.map(tx => `${tx.date},${tx.type},${tx.category},${tx.amount},"${tx.description}"`).join('\n');
    const csv = header + rows;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nuse-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">{t('settings')}</h1>

      <AchievementsCard transactions={transactions} lessonProgress={lessonProgress} />

      <Card className="mb-4">
        <CardContent className="pt-4 space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><User className="w-4 h-4" /> {t('name')}</label>
            <Input value={name} onChange={e => setName(e.target.value)} className="h-12 mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Globe className="w-4 h-4" /> {t('language')}</label>
            <Select value={lang} onValueChange={(v) => setLang(v as 'en' | 'fr' | 'ewe')}>
              <SelectTrigger className="h-12 mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="ewe">Eʋegbe</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSave} className="w-full h-12 text-base font-semibold">
            {saved ? t('savedConfirm') : t('save')}
          </Button>
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardContent className="pt-4">
          <div className="flex items-start gap-3">
            <Mic className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium">{t('helpImproveEwe')}</label>
                <Switch
                  checked={helpEwe}
                  onCheckedChange={(v) => {
                    if (!user) return;
                    setHelpEwe(v);
                    setHelpImproveEwe(user.id, v);
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">{t('helpImproveEweDesc')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardContent className="pt-4">
          <Button onClick={handleExport} variant="outline" className="w-full h-12 text-base gap-2">
            <Download className="w-5 h-5" />{t('exportData')}
          </Button>
        </CardContent>
      </Card>

      <Button onClick={handleLogout} variant="outline" className="w-full h-12 text-base font-semibold text-destructive border-destructive/30 hover:bg-destructive/10 gap-2">
        <LogOut className="w-5 h-5" />{t('logout')}
      </Button>
    </div>
  );
}
