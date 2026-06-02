import { BUSINESSES, getBusiness } from '../../data/businesses';
import { LESSON_TOPICS, ENGAGEMENT, LEARNING_KPIS } from '../../data/learningEngagement';
import { SESSIONS, COACHES } from '../../data/coachingLog';
import { SUPPORT_RECOMMENDATIONS } from '../../data/insights';
import KpiCard from '../../components/KpiCard';
import ProgressRow from '../../components/ProgressRow';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, Legend,
} from 'recharts';
import { Leaf, GraduationCap, HandHeart, Award, Flame, Calendar, Info } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

const SDGS = [
  { id: 5,  label: 'Gender Equality',          color: '#ff3a21' },
  { id: 8,  label: 'Decent Work',              color: '#a21942' },
  { id: 12, label: 'Responsible Consumption',  color: '#bf8b2e' },
  { id: 13, label: 'Climate Action',           color: '#3f7e44' },
];

export default function Growth() {
  const jobs = BUSINESSES.reduce((s, b) => s + b.employees, 0);
  const women = BUSINESSES.reduce((s, b) => s + b.womenEmployed, 0);
  const co2 = BUSINESSES.reduce((s, b) => s + (b.impact.co2AvoidedKg || 0), 0);
  const waste = BUSINESSES.reduce((s, b) => s + (b.impact.wasteDivertedKg || 0), 0);
  const households = BUSINESSES.reduce((s, b) => s + (b.impact.householdsServed || 0), 0);
  const avgGrowth = Math.round(BUSINESSES.reduce((s, b) => s + b.growthTrend, 0) / BUSINESSES.length);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyImpact = months.map((m, i) => ({
    month: m,
    CO2: Math.round((co2 / 12) * (i + 1)),
  }));

  const perBiz = BUSINESSES.map((b) => ({
    name: b.name.split(' ')[0],
    Jobs: b.employees,
    Women: b.womenEmployed,
  }));

  const upcoming = SESSIONS.filter((s) => s.status === 'upcoming');
  const completed = SESSIONS.filter((s) => s.status === 'completed');

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <header className="flex items-center gap-2">
        <Leaf size={22} style={{ color: 'var(--sc-success)' }} />
        <div>
          <h1 className="text-2xl font-bold">Impact & Learning</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            Outcomes, education progress, and coaching across your portfolio.
          </p>
        </div>
      </header>

      {/* Impact KPIs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold uppercase" style={{ color: 'var(--sc-muted)' }}>Impact</h2>
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full"
            style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}
          >
            <Info size={12} /> Illustrative — methodology in development
          </span>
        </div>

        <div
          className="sc-card p-4 text-sm flex gap-3"
          style={{ borderLeft: '3px solid var(--sc-gold)' }}
        >
          <Info size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--sc-gold)' }} />
          <div style={{ color: 'var(--sc-muted)' }}>
            <strong style={{ color: 'var(--sc-ink)' }}>How we measure.</strong>{' '}
            Jobs, women employed, growth and repayment are <strong>directly observed</strong> from
            bookkeeping and business profiles. CO₂ avoided, waste diverted and households served are{' '}
            <strong>activity-based estimates</strong> derived from declared business activity and
            standard emission factors — not third-party verified. SDG mapping is a qualitative tag
            tied to at least one measurable indicator per goal. See methodology notes below.
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="Jobs created" value={jobs} accent="green" hint="Observed" />
          <KpiCard label="Women employed" value={women} accent="gold" hint="Observed" />
          <KpiCard label="Avg. revenue growth" value={`+${avgGrowth}%`} hint="Observed" />
          <KpiCard label="Portfolio success rate" value="94%" accent="green" hint="Observed" />
          <KpiCard label="CO₂ avoided" value={`${co2.toLocaleString()} kg`} hint="Estimated" />
          <KpiCard label="Waste diverted" value={`${waste.toLocaleString()} kg`} hint="Estimated" />
          <KpiCard label="Households served" value={households} hint="Self-reported" />
          <KpiCard label="Cities reached" value={new Set(BUSINESSES.map((b) => b.location)).size} hint="Observed" />
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
              SDG alignment
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--sc-line)', color: 'var(--sc-muted)' }}>
              Qualitative tag · indicator-backed
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {SDGS.map((s) => (
              <div key={s.id} className="rounded-xl p-4 flex items-center gap-3 text-white" style={{ background: s.color }}>
                <div className="text-3xl font-bold">{s.id}</div>
                <div className="text-xs leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
          <p className="text-xs mt-3" style={{ color: 'var(--sc-muted)' }}>
            Each SDG is mapped at onboarding and tied to a measurable indicator: SDG 5 → women employed,
            SDG 8 → jobs created, SDG 12 → waste diverted (est.), SDG 13 → CO₂ avoided (est.).
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              Cumulative CO₂ avoided
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthlyImpact}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => `${v.toLocaleString()} kg`} />
                <Area type="monotone" dataKey="CO2" stroke="#2f9e6b" fill="#2f9e6b33" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              Jobs supported per business
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={perBiz}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Jobs" fill="#09423A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Women" fill="#C9B271" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Learning */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <GraduationCap size={18} style={{ color: 'var(--sc-primary)' }} />
          <h2 className="text-sm font-bold uppercase" style={{ color: 'var(--sc-muted)' }}>Learning engagement</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="Lessons completed" value={LEARNING_KPIS.lessonsCompletedThisMonth} hint="This month" accent="green" />
          <KpiCard label="Active learners" value={LEARNING_KPIS.activeLearners} icon={<Flame size={16} />} />
          <KpiCard label="Avg. streak" value={`${LEARNING_KPIS.avgStreak}d`} accent="gold" />
          <KpiCard label="Certifications" value={LEARNING_KPIS.certifications} icon={<Award size={16} />} />
        </div>

        <div className="sc-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase">Business</th>
                {LESSON_TOPICS.map((t) => (
                  <th key={t} className="text-left px-3 py-3 text-[10px] font-bold uppercase whitespace-nowrap">{t}</th>
                ))}
                <th className="text-left px-3 py-3 text-[10px] font-bold uppercase">Streak</th>
                <th className="text-left px-3 py-3 text-[10px] font-bold uppercase">Certs</th>
              </tr>
            </thead>
            <tbody>
              {ENGAGEMENT.map((e) => {
                const b = getBusiness(e.businessId);
                if (!b) return null;
                return (
                  <tr key={e.businessId} className="border-t" style={{ borderColor: 'var(--sc-line)' }}>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{b.name}</div>
                      <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>{b.owner}</div>
                    </td>
                    {e.progress.map((p, i) => (
                      <td key={i} className="px-3 py-3 min-w-[110px]">
                        <div className="flex items-center gap-2">
                          <ProgressRow value={p} color={p >= 80 ? 'var(--sc-success)' : p >= 40 ? 'var(--sc-gold)' : 'var(--sc-muted)'} />
                          <span className="text-[11px] font-semibold w-8 text-right">{p}%</span>
                        </div>
                      </td>
                    ))}
                    <td className="px-3 py-3 font-bold" style={{ color: e.streakDays >= 14 ? 'var(--sc-success)' : 'var(--sc-ink)' }}>
                      {e.streakDays}d
                    </td>
                    <td className="px-3 py-3 font-bold">{e.certifications}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Coaching */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <HandHeart size={18} style={{ color: 'var(--sc-primary)' }} />
          <h2 className="text-sm font-bold uppercase" style={{ color: 'var(--sc-muted)' }}>Coaching & support</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="Coaches" value={COACHES.length} />
          <KpiCard label="Upcoming sessions" value={upcoming.length} accent="gold" />
          <KpiCard label="Sessions this month" value={completed.length} accent="green" />
          <KpiCard label="Active recommendations" value={SUPPORT_RECOMMENDATIONS.length} />
        </div>

        <div className="sc-card p-5">
          <h3 className="text-sm font-bold uppercase mb-3 flex items-center gap-2" style={{ color: 'var(--sc-muted)' }}>
            <Calendar size={14} /> Upcoming sessions
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcoming.map((s) => {
              const b = getBusiness(s.businessId);
              return (
                <div key={s.id} className="flex gap-3 p-3 rounded-xl border" style={{ borderColor: 'var(--sc-line)' }}>
                  <div
                    className="w-12 text-center shrink-0 rounded-lg py-2"
                    style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}
                  >
                    <div className="text-[9px] font-bold uppercase">{s.date.slice(5, 7)}/{s.date.slice(8, 10)}</div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">{s.topic}</div>
                    <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>{b?.name} · with {s.coach}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>Recommended actions</h3>
          <div className="grid md:grid-cols-2 gap-3">
            {SUPPORT_RECOMMENDATIONS.map((r, i) => {
              const b = getBusiness(r.businessId);
              if (!b) return null;
              return (
                <div key={i} className="sc-card p-5 flex gap-3">
                  <div
                    className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-bold text-white"
                    style={{ background: 'var(--sc-primary)' }}
                  >
                    {b.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                      {b.name} · {b.owner}
                    </div>
                    <div className="font-semibold mt-0.5">{r.topic}</div>
                    <p className="text-sm mt-1" style={{ color: 'var(--sc-muted)' }}>
                      {r.reason}
                    </p>
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                      <button
                        className="sc-btn-ghost text-xs px-3 py-1.5"
                        onClick={() => comingSoonToast(`Scheduling "${r.topic}" with ${b.owner}`)}
                      >
                        Schedule session
                      </button>
                      <ComingSoonBadge variant="soon" size="xs" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Methodology footer */}
      <section className="sc-card p-5 text-xs space-y-3" style={{ color: 'var(--sc-muted)' }}>
        <div className="flex items-center gap-2 text-sm font-bold uppercase" style={{ color: 'var(--sc-ink)' }}>
          <Info size={14} /> Methodology notes
        </div>
        <div className="grid md:grid-cols-2 gap-x-6 gap-y-2">
          <p><strong style={{ color: 'var(--sc-ink)' }}>Observed metrics.</strong> Jobs, women employed, revenue growth, repayment compliance and active reach are calculated from NUSE bookkeeping entries and business profile fields. Refreshed nightly.</p>
          <p><strong style={{ color: 'var(--sc-ink)' }}>Estimated metrics.</strong> CO₂ avoided and waste diverted are derived from declared business activity (units produced, materials processed) multiplied by published emission/waste factors (GHG Protocol, Ecoinvent). Not third-party verified.</p>
          <p><strong style={{ color: 'var(--sc-ink)' }}>Self-reported metrics.</strong> Households served and impact narratives come from the entrepreneur and are reviewed at coaching sessions, not independently audited.</p>
          <p><strong style={{ color: 'var(--sc-ink)' }}>SDG mapping.</strong> Each business is mapped to 2–4 relevant SDGs at onboarding. We never display an SDG without a backing quantitative indicator from the lists above.</p>
        </div>
        <p className="pt-2 border-t" style={{ borderColor: 'var(--sc-line)' }}>
          A full methodology document with per-sector conversion factors will accompany Q3 partner reports.
          Until then, estimated figures are clearly labelled <em>Estimated</em> in every view.
        </p>
      </section>
    </div>
  );
}
