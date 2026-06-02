import { Link } from 'react-router-dom';
import { ArrowRight, User, Briefcase, Shield, Network, BookOpen, Wallet, BarChart3, GraduationCap } from 'lucide-react';

const partnerTypes = [
  'Microfinance institutions',
  'Community banks',
  'Women’s entrepreneurship programs',
  'NGOs',
  'Cooperatives',
  'Impact investors',
  'Accelerators & incubators',
  'Development organizations',
];

const features = [
  { icon: BookOpen, title: 'Smart bookkeeping', body: 'Manual today — voice and photo entry coming next. Every sale and expense becomes clean data.' },
  { icon: BarChart3, title: 'Business insights', body: 'Plain-language summaries based on the entrepreneur’s real numbers.' },
  { icon: GraduationCap, title: 'Learning that fits', body: 'Short, practical lessons tied to what the business actually needs.' },
  { icon: Wallet, title: 'Financing readiness', body: 'A reliable credit profile built from 90+ days of daily activity.' },
  { icon: Shield, title: 'Transparency by default', body: 'Entrepreneurs see exactly what is shared with their partner.' },
  { icon: Network, title: 'Partner connectivity', body: 'A unified data layer for the organizations supporting them.' },
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <nav className="flex items-center justify-between px-6 lg:px-12 py-5">
        <div className="flex items-center gap-2">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-white"
            style={{ background: 'var(--sc-primary)' }}
          >
            N
          </div>
          <div>
            <div className="font-bold leading-none">Nuse</div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--sc-muted)' }}>
              Investor demo
            </div>
          </div>
        </div>
        <Link to="/showcase/ecosystem" className="text-sm font-semibold" style={{ color: 'var(--sc-primary)' }}>
          How it works
        </Link>
      </nav>

      <header className="px-6 lg:px-12 pt-8 lg:pt-16 pb-12 max-w-6xl mx-auto text-center">
        <span
          className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
          style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}
        >
          The ecosystem operating system for entrepreneurship
        </span>
        <h1 className="text-4xl lg:text-6xl font-bold mt-4 leading-tight" style={{ color: 'var(--sc-primary)' }}>
          Nuse turns daily business activity into{' '}
          <span style={{ color: 'var(--sc-gold)' }}>structured financial intelligence</span>.
        </h1>
        <p className="mt-5 text-lg max-w-2xl mx-auto" style={{ color: 'var(--sc-muted)' }}>
          Entrepreneurs grow with simple bookkeeping, clear insights, and practical learning. Partner organizations
          gain portfolio visibility, impact measurement, and earlier risk signals — through one connected platform.
        </p>
      </header>

      <section className="px-6 lg:px-12 pb-16 max-w-6xl mx-auto grid md:grid-cols-2 gap-5">
        <Link
          to="/showcase/app"
          className="group sc-card p-8 hover:shadow-xl transition-all flex flex-col"
          style={{ background: 'linear-gradient(135deg,#09423A,#0b574c)', borderColor: 'transparent', color: '#fff' }}
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
            style={{ background: 'rgba(255,255,255,.12)' }}
          >
            <User size={22} />
          </div>
          <h2 className="text-2xl font-bold">Entrepreneur Portal</h2>
          <p className="mt-2 text-sm opacity-85">
            Mobile-first experience for business owners — bookkeeping, insights, learning, financing readiness,
            and a transparent view of what's shared with their partner.
          </p>
          <span className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-bold group-hover:gap-3 transition-all">
            Open the app <ArrowRight size={16} />
          </span>
        </Link>
        <Link
          to="/showcase/partner"
          className="group sc-card p-8 hover:shadow-xl transition-all flex flex-col"
          style={{ background: '#fff' }}
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
            style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}
          >
            <Briefcase size={22} />
          </div>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--sc-primary)' }}>
            Partner Dashboard
          </h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--sc-muted)' }}>
            Portfolio, risk monitoring, insights, and impact reporting for the organizations that finance, coach,
            and support entrepreneurs.
          </p>
          <span
            className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-bold group-hover:gap-3 transition-all"
            style={{ color: 'var(--sc-primary)' }}
          >
            Open the dashboard <ArrowRight size={16} />
          </span>
        </Link>
      </section>

      <section className="px-6 lg:px-12 py-16" style={{ background: '#fff' }}>
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center" style={{ color: 'var(--sc-primary)' }}>
            One platform, two experiences, one ecosystem
          </h2>
          <div className="mt-10 grid md:grid-cols-3 gap-5">
            {features.map((f) => (
              <div key={f.title} className="p-5 rounded-2xl" style={{ background: 'var(--sc-ivory)' }}>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                  style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}
                >
                  <f.icon size={20} />
                </div>
                <h3 className="font-bold">{f.title}</h3>
                <p className="text-sm mt-1" style={{ color: 'var(--sc-muted)' }}>
                  {f.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 lg:px-12 py-16 max-w-6xl mx-auto text-center">
        <div className="text-xs uppercase font-bold tracking-wider" style={{ color: 'var(--sc-muted)' }}>
          Built for
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {partnerTypes.map((p) => (
            <span
              key={p}
              className="px-3 py-1.5 rounded-full text-sm font-medium"
              style={{ background: '#fff', border: '1px solid var(--sc-line)', color: 'var(--sc-ink)' }}
            >
              {p}
            </span>
          ))}
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs" style={{ borderColor: 'var(--sc-line)', color: 'var(--sc-muted)' }}>
        © Nuse — sample demo data, illustrative only.
      </footer>
    </div>
  );
}
