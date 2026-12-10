

type ToastFn = ReturnType<typeof useToast>['toast'];
import { errorMessage } from '@/lib/errors';
import { useEffect, useState } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { t } from '@/lib/i18n';

import { useToast } from '@/hooks/use-toast';

import { getSetting, setSetting, SETTING_ADMIN_WHATSAPP, SETTING_ADMIN_NOTIFY_EMAIL } from '@/lib/appSettings';

export default function SettingsTab({ toast }: { toast: ToastFn }) {
  const [adminWa, setAdminWa] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      getSetting(SETTING_ADMIN_WHATSAPP).catch(() => null),
      getSetting(SETTING_ADMIN_NOTIFY_EMAIL).catch(() => null),
    ]).then(([wa, em]) => {
      setAdminWa(wa ?? '');
      setAdminEmail(em ?? '');
      setLoaded(true);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setSetting(SETTING_ADMIN_WHATSAPP, adminWa.trim());
      await setSetting(SETTING_ADMIN_NOTIFY_EMAIL, adminEmail.trim());
      toast({ title: t('settingsSaved'), duration: 2000 });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4 space-y-3">
          <h3 className="text-sm font-semibold">{t('appSettings')}</h3>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{t('adminWhatsappSetting')}</label>
            <Input
              type="tel"
              placeholder="+228..."
              value={adminWa}
              onChange={e => setAdminWa(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-1">{t('adminWhatsappHelp')}</p>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Notify email</label>
            <Input
              type="email"
              placeholder="admin@example.com"
              value={adminEmail}
              onChange={e => setAdminEmail(e.target.value)}
            />
          </div>
          <Button onClick={handleSave} disabled={saving || !loaded} className="w-full h-12">
            {saving ? '...' : t('saveSettings')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
