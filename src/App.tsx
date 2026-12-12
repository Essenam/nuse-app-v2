import '@/lib/healthI18n';
import '@/lib/debtsI18n';
import '@/lib/stockI18n';
import '@/lib/historyI18n';
const Stock = lazyPage(() => import('./pages/Stock'));
import '@/lib/planningI18n';
import '@/lib/homeI18n';
import '@/lib/learnI18n';
const Debts = lazyPage(() => import('@/pages/Debts'));
const Health = lazyPage(() => import('@/pages/Health'));
import { Suspense } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { lazyPage } from '@/lib/lazyPage';
import PageLoading from '@/components/PageLoading';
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
import RememberThisUser from '@/components/RememberThisUser';
const Login = lazyPage(() => import('@/pages/Login'));
const PartnerLogin = lazyPage(() => import('@/pages/PartnerLogin'));
const Onboarding = lazyPage(() => import('@/pages/Onboarding'));
const Index = lazyPage(() => import('@/pages/Index'));
import Record from '@/pages/Record';
const History = lazyPage(() => import('@/pages/History'));
const Learn = lazyPage(() => import('@/pages/Learn'));
const You = lazyPage(() => import('@/pages/You'));
const Admin = lazyPage(() => import('@/pages/Admin'));
const Loans = lazyPage(() => import('@/pages/Loans'));
const LoanCalculator = lazyPage(() => import('@/pages/LoanCalculator'));
const LoanApply = lazyPage(() => import('@/pages/LoanApply'));
const LoanDetail = lazyPage(() => import('@/pages/LoanDetail'));
const Demo = lazyPage(() => import('@/pages/Demo'));
const NotFound = lazyPage(() => import('@/pages/NotFound'));
const PartnerLayout = lazyPage(() => import('@/components/partner/PartnerLayout'));
const PartnerDashboard = lazyPage(() => import('@/pages/partner/PartnerDashboard'));
const PartnerClients = lazyPage(() => import('@/pages/partner/PartnerClients'));
const PartnerClientDetail = lazyPage(() => import('@/pages/partner/PartnerClientDetail'));
const PartnerPayments = lazyPage(() => import('@/pages/partner/PartnerPayments'));
const PartnerLoans = lazyPage(() => import('@/pages/partner/PartnerLoans'));
const PartnerReports = lazyPage(() => import('@/pages/partner/PartnerReports'));
const PartnerAlerts = lazyPage(() => import('@/pages/partner/PartnerAlerts'));
const PartnerSettings = lazyPage(() => import('@/pages/partner/PartnerSettings'));
const PartnerHelp = lazyPage(() => import('@/pages/partner/PartnerHelp'));
const PartnerDemoLayout = lazyPage(() => import('@/components/partner/PartnerDemoLayout'));
const PartnerDemoNdaGate = lazyPage(() => import('@/components/partner/PartnerDemoNdaGate'));
const PartnerDemoDashboard = lazyPage(() => import('@/pages/partner-demo/DemoDashboard'));
const DemoClients = lazyPage(() => import('@/pages/partner-demo/DemoClients'));
const DemoClientDetail = lazyPage(() => import('@/pages/partner-demo/DemoClientDetail'));
const DemoLoans = lazyPage(() => import('@/pages/partner-demo/DemoLoans'));
const DemoImpactReport = lazyPage(() => import('@/pages/partner-demo/DemoImpactReport'));
const DemoTour = lazyPage(() => import('@/pages/partner-demo/DemoTour'));
const DemoLivePreview = lazyPage(() => import('@/pages/partner-demo/DemoLivePreview'));
const ShowcaseApp = lazyPage(() => import('@/showcase/ShowcaseApp'));
const ProLayout = lazyPage(() => import('@/pages/pro/ProLayout'));
const ProDashboard = lazyPage(() => import('@/pages/pro/ProDashboard'));
const ProLearn = lazyPage(() => import('@/pages/pro/ProLearn'));
const ProReports = lazyPage(() => import('@/pages/pro/ProReports'));
const ProInventory = lazyPage(() => import('@/pages/pro/ProInventory'));
const ProProfile = lazyPage(() => import('@/pages/pro/ProProfile'));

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
        <RememberThisUser />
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
      <RememberThisUser />
      <AppHeader />
      <main id="main-content">
      <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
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
      </Suspense>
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
            <Suspense fallback={<PageLoading full />}>
              <AppRoutes />
            </Suspense>
          </ErrorBoundary>
        </TooltipProvider>
      </AuthProvider>
    </LanguageProvider>
  </PersistQueryClientProvider>
);

export default App;

