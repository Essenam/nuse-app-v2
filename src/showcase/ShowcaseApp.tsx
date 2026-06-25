import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ShowcaseLangProvider } from './i18n';
import ViewSwitcher from './components/ViewSwitcher';
import PhoneFrame from './components/PhoneFrame';
import BottomNavEntrepreneur from './components/BottomNavEntrepreneur';
import SidebarPartner from './components/SidebarPartner';
import PartnerMobileNav from './components/PartnerMobileNav';
import DemoPreviewStrip from './components/DemoPreviewStrip';
import ShowcasePartnerGate from './components/ShowcasePartnerGate';

import Landing from './pages/Landing';
import Ecosystem from './pages/Ecosystem';

import Home from './pages/entrepreneur/Home';
import Bookkeeping from './pages/entrepreneur/Bookkeeping';
import Insights from './pages/entrepreneur/Insights';
import Financing from './pages/entrepreneur/Financing';
import Learn from './pages/entrepreneur/Learn';
import Transparency from './pages/entrepreneur/Transparency';

import Overview from './pages/partner/Overview';
import Portfolio from './pages/partner/Portfolio';
import BusinessProfile from './pages/partner/BusinessProfile';
import RiskAlerts from './pages/partner/RiskAlerts';
import Growth from './pages/partner/Growth';
import Reports from './pages/partner/Reports';

function EntrepreneurLayout() {
  return (
    <PhoneFrame>
      <div className="flex flex-col min-h-full">
        <DemoPreviewStrip scope="entrepreneur" />
        <div className="flex-1">
          <Outlet />
        </div>
        <BottomNavEntrepreneur />
      </div>
    </PhoneFrame>
  );
}

function PartnerLayout() {
  return (
    <div className="flex min-h-screen">
      <SidebarPartner />
      <main className="flex-1 min-w-0">
        <PartnerMobileNav />
        <DemoPreviewStrip scope="partner" />
        <Outlet />
      </main>
    </div>
  );
}

export default function ShowcaseApp() {
  return (
    <div className="showcase-root">
      <ShowcaseLangProvider>
      <BrowserRouter>
        <ShowcasePartnerGate>
          <ViewSwitcher />
          <Toaster position="top-center" richColors />
          <Routes>
            <Route path="/showcase" element={<Landing />} />
            <Route path="/showcase/ecosystem" element={<Ecosystem />} />

            <Route path="/showcase/app" element={<EntrepreneurLayout />}>
              <Route index element={<Home />} />
              <Route path="bookkeeping" element={<Bookkeeping />} />
              <Route path="insights" element={<Insights />} />
              <Route path="financing" element={<Financing />} />
              <Route path="learn" element={<Learn />} />
              <Route path="transparency" element={<Transparency />} />
              <Route path="voice" element={<Navigate to="/showcase/app/bookkeeping" replace />} />
              <Route path="goals" element={<Navigate to="/showcase/app" replace />} />
              <Route path="coach" element={<Navigate to="/showcase/app/insights" replace />} />
            </Route>

            <Route path="/showcase/partner" element={<PartnerLayout />}>
              <Route index element={<Overview />} />
              <Route path="portfolio" element={<Portfolio />} />
              <Route path="portfolio/:businessId" element={<BusinessProfile />} />
              <Route path="risk-alerts" element={<RiskAlerts />} />
              <Route path="growth" element={<Growth />} />
              <Route path="reports" element={<Reports />} />
              {/* Redirects from old routes */}
              <Route path="insights" element={<Navigate to="/showcase/partner" replace />} />
              <Route path="alerts" element={<Navigate to="/showcase/partner/risk-alerts" replace />} />
              <Route path="risk" element={<Navigate to="/showcase/partner/risk-alerts" replace />} />
              <Route path="pipeline" element={<Navigate to="/showcase/partner/portfolio" replace />} />
              <Route path="support" element={<Navigate to="/showcase/partner/growth" replace />} />
              <Route path="learning" element={<Navigate to="/showcase/partner/growth" replace />} />
              <Route path="impact" element={<Navigate to="/showcase/partner/growth" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/showcase" replace />} />
          </Routes>
        </ShowcasePartnerGate>
      </BrowserRouter>
      </ShowcaseLangProvider>
    </div>
  );
}
