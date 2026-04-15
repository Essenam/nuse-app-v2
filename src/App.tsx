import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { isLoggedIn } from '@/lib/storage';
import { getLanguage } from '@/lib/i18n';
import BottomNav from '@/components/BottomNav';
import OfflineBanner from '@/components/OfflineBanner';
import Login from '@/pages/Login';
import Index from '@/pages/Index';
import Record from '@/pages/Record';
import History from '@/pages/History';
import Learn from '@/pages/Learn';
import You from '@/pages/You';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient();

const App = () => {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn());
  // Force re-render on language change
  const [, setLangKey] = useState(getLanguage());

  if (!loggedIn) {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Login onLogin={() => setLoggedIn(true)} />
        </TooltipProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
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
    </QueryClientProvider>
  );
};

export default App;
