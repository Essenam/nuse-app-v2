import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { Button } from '@/components/ui/button';

import { LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

import { supabase } from '@/integrations/supabase/client';
import VoiceCorrectionsTab from '@/components/admin/VoiceCorrectionsTab';
import LearnAdminTab from '@/components/admin/LearnAdminTab';
import LoansTab from '@/components/admin/LoansTab';
import DemoCodesTab from '@/components/admin/DemoCodesTab';
import MfiOrgsTab from '@/components/admin/MfiOrgsTab';
import PhoneCodesTab from '@/components/admin/PhoneCodesTab';
import PartnerDemoLinksTab from '@/components/admin/PartnerDemoLinksTab';
import ProContentTab from '@/components/admin/ProContentTab';
import PartnerRequestsTab from '@/components/admin/PartnerRequestsTab';

import LoanPartnerTab from '@/components/admin/LoanPartnerTab';

import PartnerViewTab from '@/components/admin/PartnerViewTab';
import PilotTab from '@/components/admin/PilotTab';
import UsersTab from '@/components/admin/UsersTab';
import CategoriesTab from '@/components/admin/CategoriesTab';
import StatsTab from '@/components/admin/StatsTab';
import ContentTab from '@/components/admin/ContentTab';
import SettingsTab from '@/components/admin/SettingsTab';
export default function Admin() {
  useLanguage();
  const { isAdmin, isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  if (!isAdmin) return <div className="p-8 text-center text-muted-foreground">Access denied</div>;

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold flex items-center gap-2">
          🛡️ {t('admin')}
          <span className={`text-xs px-2 py-0.5 rounded-full ${isSuperAdmin ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            {isSuperAdmin ? 'Super Admin' : 'Admin'}
          </span>
        </h1>
        <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1">
          <LogOut className="w-4 h-4" /> {t('logout')}
        </Button>
      </div>

      <Tabs defaultValue="pilot">
        <div className="overflow-x-auto mb-4">
          <TabsList className="inline-flex h-auto gap-0.5 min-w-full">
            <TabsTrigger value="pilot">🎯 Pilot</TabsTrigger>
            <TabsTrigger value="loanpartner">🤝 {t('adminLoanPartner')}</TabsTrigger>
            <TabsTrigger value="learn">🎓 {t('laTab')}</TabsTrigger>
            <TabsTrigger value="partner-view">🏦 Org</TabsTrigger>
            <TabsTrigger value="users">{t('users')}</TabsTrigger>
            <TabsTrigger value="categories">{t('categories')}</TabsTrigger>
            <TabsTrigger value="stats">{t('stats')}</TabsTrigger>
            <TabsTrigger value="content">{t('content')}</TabsTrigger>
            <TabsTrigger value="voice">Voice</TabsTrigger>
            <TabsTrigger value="loans">Loans</TabsTrigger>
            <TabsTrigger value="phone">Phone</TabsTrigger>
            <TabsTrigger value="demo">Demo</TabsTrigger>
            <TabsTrigger value="partner-links">Links</TabsTrigger>
            <TabsTrigger value="pro">✨ Pro</TabsTrigger>
            <TabsTrigger value="partner-requests">🤝 Requests</TabsTrigger>
            {isSuperAdmin && <TabsTrigger value="mfis">MFIs</TabsTrigger>}
            <TabsTrigger value="settings">{t('settings')}</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="pilot"><PilotTab toast={toast} /></TabsContent>
        <TabsContent value="loanpartner"><LoanPartnerTab toast={toast} /></TabsContent>
        <TabsContent value="learn"><LearnAdminTab toast={toast} /></TabsContent>
        <TabsContent value="partner-view"><PartnerViewTab /></TabsContent>
        <TabsContent value="users"><UsersTab queryClient={queryClient} toast={toast} isSuperAdmin={isSuperAdmin} /></TabsContent>
        <TabsContent value="categories"><CategoriesTab queryClient={queryClient} toast={toast} isSuperAdmin={isSuperAdmin} /></TabsContent>
        <TabsContent value="stats"><StatsTab /></TabsContent>
        <TabsContent value="content"><ContentTab /></TabsContent>
        <TabsContent value="voice"><VoiceCorrectionsTab toast={toast} /></TabsContent>
        <TabsContent value="loans"><LoansTab toast={toast} /></TabsContent>
        <TabsContent value="phone"><PhoneCodesTab toast={toast} /></TabsContent>
        <TabsContent value="demo"><DemoCodesTab toast={toast} /></TabsContent>
        <TabsContent value="partner-links"><PartnerDemoLinksTab toast={toast} /></TabsContent>
        <TabsContent value="pro"><ProContentTab toast={toast} /></TabsContent>
        <TabsContent value="partner-requests"><PartnerRequestsTab toast={toast} /></TabsContent>
        {isSuperAdmin && <TabsContent value="mfis"><MfiOrgsTab toast={toast} /></TabsContent>}
        <TabsContent value="settings"><SettingsTab toast={toast} /></TabsContent>
      </Tabs>
    </div>
  );
}
