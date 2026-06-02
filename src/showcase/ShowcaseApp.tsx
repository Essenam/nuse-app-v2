import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import ViewSwitcher from './components/ViewSwitcher';
import PhoneFrame from './components/PhoneFrame';
import BottomNavEntrepreneur from './components/BottomNavEntrepreneur';
import SidebarPartner from './components/SidebarPartner';
import PartnerMobileNav from './components/PartnerMobileNav';
import DemoPreviewStrip from './components/DemoPreviewStrip';

import Landing from './pages/Landing';
import Ecosystem from './pages/Ecosystem';

import Home from './pages/entrepreneur/Home';
import Bookkeeping from './pages/entrepreneur/Bookkeeping';
import Voice from './pages/entrepreneur/Voice';
import Insights from './pages/entrepreneur/Insights';
import Financing from './pages/entrepreneur/Financing';
import Goals from './pages/entrepreneur/Goals';
import Learn from './pages/entrepreneur/Learn';
import Coach from './pages/entrepreneur/Coach';
import Transparency from './pages/entrepreneur/Transparency';

import Overview from './pages/partner/Overview';
import Portfolio from './pages/partner/Portfolio';
import BusinessProfile from './pages/partner/BusinessProfile';
import PartnerInsights from './pages/partner/Insights';
import Risk from './pages/partner/Risk';
import Impact from './pages/partner/Impact';
import Support from './pages/partner/Support';
import Alerts from './pages/partner/Alerts';
import Pipeline from './pages/partner/Pipeline';
import LearningEngagement from './pages/partner/LearningEngagement';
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
      <BrowserRouter>
        <ViewSwitcher />
        <Toaster position="top-center" richColors />
        <Routes>
          <Route path="/showcase" element={<Landing />} />
          <Route path="/showcase/ecosystem" element={<Ecosystem />} />

          <Route path="/showcase/app" element={<EntrepreneurLayout />}>
            <Route index element={<Home />} />
            <Route path="bookkeeping" element={<Bookkeeping />} />
            <Route path="voice" element={<Voice />} />
            <Route path="insights" element={<Insights />} />
            <Route path="financing" element={<Financing />} />
            <Route path="goals" element={<Goals />} />
            <Route path="learn" element={<Learn />} />
            <Route path="coach" element={<Coach />} />
            <Route path="transparency" element={<Transparency />} />
          </Route>

          <Route path="/showcase/partner" element={<PartnerLayout />}>
            <Route index element={<Overview />} />
            <Route path="alerts" element={<Alerts />} />
            <Route path="portfolio" element={<Portfolio />} />
            <Route path="portfolio/:businessId" element={<BusinessProfile />} />
            <Route path="pipeline" element={<Pipeline />} />
            <Route path="insights" element={<PartnerInsights />} />
            <Route path="support" element={<Support />} />
            <Route path="learning" element={<LearningEngagement />} />
            <Route path="impact" element={<Impact />} />
            <Route path="risk" element={<Risk />} />
            <Route path="reports" element={<Reports />} />
          </Route>

          <Route path="*" element={<Navigate to="/showcase" replace />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}
