import '@/lib/healthI18n';
import '@/lib/debtsI18n';
import '@/lib/stockI18n';
import '@/lib/historyI18n';
import Stock from './pages/Stock';
import '@/lib/planningI18n';
import '@/lib/learnI18n';
import Debts from '@/pages/Debts';
import Health from '@/pages/Health';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { forgetAccountData, QUERY_CACHE_KEY } from '@/lib/deviceData';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LanguageProvider } from '@/lib/LanguageContext';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import BottomNav from '@/components/BottomNav';
import AppHeader from '@/components/AppHeader';
import Brand from '@/components/Brand';
import OfflineBanner from '@/components/OfflineBanner';
import PinChangeBanner from '@/components/PinChangeBanner';
import Login from '@/pages/Login';
import PartnerLogin from '@/pages/PartnerLogin';
import Onboarding from '@/pages/Onboarding';
import Index from '@/pages/Index';
import Record from '@/pages/Record';
import History from '@/pages/History';
import Learn from '@/pages/Learn';
import You from '@/pages/You';
import Admin from '@/pages/Admin';
import Loans from '@/pages/Loans';
import LoanCalculator from '@/pages/LoanCalculator';
import LoanApply from '@/pages/LoanApply';
import LoanDetail from '@/pages/LoanDetail';
import Demo from '@/pages/Demo';
import NotFound from '@/pages/NotFound';
import PartnerLayout from '@/components/partner/PartnerLayout';
import PartnerDashboard from '@/pages/partner/PartnerDashboard';
import PartnerClients from '@/pages/partner/PartnerClients';
import PartnerClientDetail from '@/pages/partner/PartnerClientDetail';
import PartnerPayments from '@/pages/partner/PartnerPayments';
import PartnerLoans from '@/pages/partner/PartnerLoans';
import PartnerReports from '@/pages/partner/PartnerReports';
import PartnerAlerts from '@/pages/partner/PartnerAlerts';
import PartnerSettings from '@/pages/partner/PartnerSettings';
import PartnerHelp from '@/pages/partner/PartnerHelp';
import PartnerDemoLayout from '@/components/partner/PartnerDemoLayout';
import PartnerDemoNdaGate from '@/components/partner/PartnerDemoNdaGate';
import PartnerDemoDashboard from '@/pages/partner-demo/DemoDashboard';
import DemoClients from '@/pages/partner-demo/DemoClients';
import DemoClientDetail from '@/pages/partner-demo/DemoClientDetail';
import DemoLoans from '@/pages/partner-demo/DemoLoans';
import DemoImpactReport from '@/pages/partner-demo/DemoImpactReport';
import DemoTour from '@/pages/partner-demo/DemoTour';
import DemoLivePreview from '@/pages/partner-demo/DemoLivePreview';
import ShowcaseApp from '@/showcase/ShowcaseApp';
import ProLayout from '@/pages/pro/ProLayout';
import ProDashboard from '@/pages/pro/ProDashboard';
import ProLearn from '@/pages/pro/ProLearn';
import ProReports from '@/pages/pro/ProReports';
import ProInventory from '@/pages/pro/ProInventory';
import ProProfile from '@/pages/pro/ProProfile';

// Persisted React Query cache so the app loads with last-known data when offline.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24 * 7, // 7 days — required for persistence to retain data
      staleTime: 1000 * 30,
      refetchOnWindowFocus: false,
    },
  },
});

const persister = createSyncStoragePersister({
  storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  key: QUERY_CACHE_KEY,
  throttleTime: 1000,
});

// On sign-out, drop every cached record of the previous account (audit H4).
supabase.auth.onAuthStateChange((event) => {
  if (event !== 'SIGNED_OUT') return;
  queryClient.clear();
  Promise.resolve(persister.removeClient()).finally(() => { forgetAccountData(); });
});

function PartnerDemoApp() {
  return (
    <BrowserRouter>
      <PartnerDemoNdaGate>
        <Routes>
          <Route path="/partner-demo" element={<PartnerDemoLayout />}>
            <Route index element={<PartnerDemoDashboard />} />
            <Route path="clients" element={<DemoClients />} />
            <Route path="clients/:id" element={<DemoClientDetail />} />
            <Route path="loans" element={<DemoLoans />} />
            <Route path="impact" element={<DemoImpactReport />} />
            <Route path="tour" element={<DemoTour />} />
            <Route path="live-preview" element={<DemoLivePreview />} />
          </Route>
          <Route path="*" element={<Navigate to="/partner-demo" replace />} />
        </Routes>
      </PartnerDemoNdaGate>
    </BrowserRouter>
  );
}

function AppRoutes() {
  const { user, profile, isAdmin, isMfiStaff, isPro, loading } = useAuth();
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';

  // Public partner sales demo — no auth, no Supabase, no gate beyond a simple NDA.
  if (currentPath.startsWith('/partner-demo')) {
    return <PartnerDemoApp />;
  }

  // Public investor-ready showcase — no auth, generic branding, both views.
  if (currentPath.startsWith('/showcase')) {
    return <ShowcaseApp />;
  }




  if (loading) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <div className="text-center">
          <Brand size="md" showWordmark />
          <p className="text-muted-foreground mt-3">Loading…</p>
        </div>
      </div>
    );
  }

  // Logged out: route-aware login choice. Demo links are public — anyone with a valid code can open
  // them without a Lovable login, so we expose /demo/:code at the top of the public router.
  if (!user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/demo/:code" element={<Demo />} />
          <Route path="/partner/login" element={<PartnerLogin />} />
          <Route path="/partner" element={<Navigate to="/partner/login" replace />} />
          <Route path="/partner/*" element={<Navigate to="/partner/login" replace />} />
          <Route path="*" element={<Login />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Allow switching into the partner login even if a borrower session is already active.
  if (currentPath === '/partner/login' && !isAdmin && !isMfiStaff) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<PartnerLogin />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Admin shell — fully separated from borrower app
  if (isAdmin) {
    return (
      <BrowserRouter>
        <PinChangeBanner />
        <Routes>
          <Route path="/demo/:code" element={<Demo />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // MFI partner shell
  if (isMfiStaff && !isAdmin) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/partner" element={<PartnerLayout />}>
            <Route index element={<PartnerDashboard />} />
            <Route path="clients" element={<PartnerClients />} />
            <Route path="clients/:id" element={<PartnerClientDetail />} />
            <Route path="payments" element={<PartnerPayments />} />
            <Route path="loans" element={<PartnerLoans />} />
            <Route path="reports" element={<PartnerReports />} />
            <Route path="alerts" element={<PartnerAlerts />} />
            <Route path="settings" element={<PartnerSettings />} />
            <Route path="help" element={<PartnerHelp />} />
          </Route>
          <Route path="*" element={<Navigate to="/partner" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Pro shell — structured business clients (We Power Fund tier)
  if (isPro && !isAdmin && !isMfiStaff) {
    if (profile && !profile.onboarding_complete) return <><PinChangeBanner /><Onboarding /></>;
    return (
      <BrowserRouter>
        <OfflineBanner />
        <PinChangeBanner />
        <Routes>
          <Route path="/pro" element={<ProLayout />}>
            <Route index element={<ProDashboard />} />
            <Route path="learn" element={<ProLearn />} />
            <Route path="reports" element={<ProReports />} />
            <Route path="inventory" element={<ProInventory />} />
            <Route path="profile" element={<ProProfile />} />
          </Route>
          <Route path="/demo/:code" element={<Demo />} />
          <Route path="*" element={<Navigate to="/pro" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Borrower onboarding gate — only for borrowers without any staff/admin role.
  // MFI staff and admins are handled in the branches above and must never reach this gate.
  if (isMfiStaff || isAdmin) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <div className="text-center">
          <Brand size="md" showWordmark />
          <p className="text-muted-foreground mt-3">Loading…</p>
        </div>
      </div>
    );
  }
  if (profile && !profile.onboarding_complete) {
    return <><PinChangeBanner /><Onboarding /></>;
  }

  // Borrower shell
  return (
    <BrowserRouter>
      <OfflineBanner />
      <PinChangeBanner />
      <AppHeader />
      <main id="main-content">
      <Routes>
        <Route path="/" element={<Navigate to="/record" replace />} />
        <Route path="/home" element={<Index />} />
        <Route path="/record" element={<Record />} />
        <Route path="/history" element={<History />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/health" element={<Health />} />
        <Route path="/debts" element={<Debts />} />
        <Route path="/stock" element={<Stock />} />
        <Route path="/you" element={<You />} />
        <Route path="/loans" element={<Loans />} />
        <Route path="/loans/calculator" element={<LoanCalculator />} />
        <Route path="/loans/apply/:lenderId" element={<LoanApply />} />
        <Route path="/loans/applications/:id" element={<LoanDetail />} />
        <Route path="/demo/:code" element={<Demo />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </main>
      <BottomNav />
    </BrowserRouter>
  );
}

const App = () => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{
      persister,
      maxAge: 1000 * 60 * 60 * 24 * 7,
      buster: 'v1',
    }}
  >
    <LanguageProvider>
      <AuthProvider>
        <TooltipProvider>          <Toaster />
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </TooltipProvider>
      </AuthProvider>
    </LanguageProvider>
  </PersistQueryClientProvider>
);

export default App;

