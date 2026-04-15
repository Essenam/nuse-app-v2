import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { isLoggedIn, hasCompletedOnboarding } from '@/lib/storage';
import { LanguageProvider } from '@/lib/LanguageContext';
import BottomNav from '@/components/BottomNav';
import OfflineBanner from '@/components/OfflineBanner';
import Login from '@/pages/Login';
import Onboarding from '@/pages/Onboarding';
import Index from '@/pages/Index';
import Record from '@/pages/Record';
import History from '@/pages/History';
import Learn from '@/pages/Learn';
import You from '@/pages/You';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient();

const App = () => {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn());
  const [onboarded, setOnboarded] = useState(hasCompletedOnboarding());

  if (!loggedIn) {
    return (
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Login onLogin={() => {
              setLoggedIn(true);
              setOnboarded(hasCompletedOnboarding());
            }} />
          </TooltipProvider>
        </LanguageProvider>
      </QueryClientProvider>
    );
  }

  if (!onboarded) {
    return (
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Onboarding onComplete={() => setOnboarded(true)} />
          </TooltipProvider>
        </LanguageProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <BrowserRouter>
            <OfflineBanner />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/record" element={<Record />} />
              <Route path="/history" element={<History />} />
              <Route path="/learn" element={<Learn />} />
              <Route path="/you" element={<You onLogout={() => setLoggedIn(false)} />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <BottomNav />
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

export default App;
