import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LanguageProvider } from '@/lib/LanguageContext';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import BottomNav from '@/components/BottomNav';
import Brand from '@/components/Brand';
import OfflineBanner from '@/components/OfflineBanner';
import PinChangeBanner from '@/components/PinChangeBanner';
import Login from '@/pages/Login';
import AdminLogin from '@/pages/AdminLogin';
import Onboarding from '@/pages/Onboarding';
import Index from '@/pages/Index';
import Record from '@/pages/Record';
import History from '@/pages/History';
import Learn from '@/pages/Learn';
import You from '@/pages/You';
import Admin from '@/pages/Admin';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient();

function AppRoutes() {
  const { user, profile, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Brand size="md" showWordmark />
          <p className="text-muted-foreground mt-3">Loading…</p>
        </div>
      </div>
    );
  }

  // Logged out: route-aware login choice
  if (!user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="*" element={<Login />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Admin shell — fully separated from borrower app
  if (isAdmin) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Borrower onboarding gate
  if (profile && !profile.onboarding_complete) {
    return <Onboarding />;
  }

  // Borrower shell
  return (
    <BrowserRouter>
      <OfflineBanner />
      <PinChangeBanner />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/record" element={<Record />} />
        <Route path="/history" element={<History />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/you" element={<You />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <BottomNav />
    </BrowserRouter>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <AppRoutes />
        </TooltipProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
