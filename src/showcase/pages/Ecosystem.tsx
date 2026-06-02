import { Smartphone, Database, BookOpen, Building2, Rocket, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const steps = [
  { n: 1, icon: Smartphone, title: 'Entrepreneur records activity', body: 'Daily sales, expenses, inventory — captured manually, by voice, or by photo.' },
  { n: 2, icon: Database, title: 'Nuse organizes and analyzes', body: 'AI structures the data into clean books, KPIs, and insights — in real time.' },
  { n: 3, icon: BookOpen, title: 'Entrepreneur receives value', body: 'Bookkeeping, coaching, financial insights, and learning — tailored to their numbers.' },
  { n: 4, icon: Building2, title: 'Partner organizations gain visibility', body: 'Portfolio dashboards, risk monitoring, and impact reporting — without spreadsheets.' },
  { n: 5, icon: Rocket, title: 'New opportunities unlocked', body: 'Financing readiness, follow-on capital, and business growth support, earned through data.' },
];

export default function Ecosystem() {
  return (
    <div className="min-h-screen">
      <nav className="flex items-center justify-between px-6 lg:px-12 py-5">
        <Link to="/showcase" className="flex items-center gap-2">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-white"
            style={{ background: 'var(--sc-primary)' }}
          >
            N
          </div>
          <div className="font-bold">Nuse</div>
        </Link>
        <div className="flex gap-2">
          <Link to="/showcase/app" className="sc-btn-ghost text-sm">Entrepreneur view</Link>
          <Link to="/showcase/partner" className="sc-btn text-sm">Partner view</Link>
        </div>
      </nav>

      <header className="px-6 lg:px-12 pt-10 pb-10 max-w-5xl mx-auto text-center">
        <h1 className="text-4xl lg:text-5xl font-bold" style={{ color: 'var(--sc-primary)' }}>
          How Nuse connects the ecosystem
        </h1>
        <p className="mt-4 text-lg" style={{ color: 'var(--sc-muted)' }}>
          From daily activity to financial intelligence to portfolio visibility and growth opportunities.
        </p>
      </header>

      <section className="px-6 lg:px-12 pb-20 max-w-5xl mx-auto space-y-4">
        {steps.map((s, i) => (
          <div key={s.n} className="relative">
            <div className="sc-card p-6 flex gap-5 items-start">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 text-white font-bold"
                style={{ background: 'var(--sc-primary)' }}
              >
                <s.icon size={22} />
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sc-gold)' }}>
                  Step {s.n}
                </div>
                <h2 className="text-xl font-bold mt-0.5">{s.title}</h2>
                <p className="mt-1.5 text-sm" style={{ color: 'var(--sc-muted)' }}>
                  {s.body}
                </p>
              </div>
            </div>
            {i < steps.length - 1 && (
              <div className="flex justify-center py-2">
                <ArrowRight size={20} style={{ color: 'var(--sc-gold)', transform: 'rotate(90deg)' }} />
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
