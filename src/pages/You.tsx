import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LogOut, Download, User, Briefcase, Globe } from 'lucide-react';
import { getUser, saveUser, logout, exportToCSV } from '@/lib/storage';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';

interface YouProps {
  onLogout: () => void;
}

export default function You({ onLogout }: YouProps) {
  const { language, changeLanguage } = useLanguage();
  const user = getUser();
  const [name, setName] = useState(user?.name || '');
  const [businessType, setBusinessType] = useState(user?.businessType || '');
  const [lang, setLang] = useState(language);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (user) {
      saveUser({ ...user, name: name.trim(), businessType: businessType.trim(), language: lang });
      changeLanguage(lang);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const handleExport = () => {
    const csv = exportToCSV();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nuse-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLogout = () => {
    logout();
    onLogout();
  };

  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">{t('settings')}</h1>

      <Card className="mb-4">
        <CardContent className="pt-4 space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <User className="w-4 h-4" /> {t('name')}
            </label>
            <Input value={name} onChange={e => setName(e.target.value)} className="h-12 mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> {t('businessType')}
            </label>
            <Input value={businessType} onChange={e => setBusinessType(e.target.value)} className="h-12 mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Globe className="w-4 h-4" /> {t('language')}
            </label>
            <Select value={lang} onValueChange={(v: 'en' | 'fr' | 'ewe') => setLang(v)}>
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
          <Button onClick={handleExport} variant="outline" className="w-full h-12 text-base gap-2">
            <Download className="w-5 h-5" />
            {t('exportData')}
          </Button>
        </CardContent>
      </Card>

      <Button onClick={handleLogout} variant="outline" className="w-full h-12 text-base font-semibold text-destructive border-destructive/30 hover:bg-destructive/10 gap-2">
        <LogOut className="w-5 h-5" />
        {t('logout')}
      </Button>
    </div>
  );
}
