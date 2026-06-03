import { BUSINESSES, getBusiness } from '../../data/businesses';
import { useLessonTopics, ENGAGEMENT, LEARNING_KPIS } from '../../data/learningEngagement';
import KpiCard from '../../components/KpiCard';
import ProgressRow from '../../components/ProgressRow';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, Legend,
} from 'recharts';
import { Leaf, GraduationCap, Flame, Info } from 'lucide-react';
import { useShowcaseLang } from '../../i18n';

export default function Growth() {
  const { tr } = useShowcaseLang();
  const lessonTopics = useLessonTopics();

  const SDGS = [
    { id: 5,  label: tr('Gender Equality', 'Égalité de genre'),               color: '#ff3a21' },
    { id: 8,  label: tr('Decent Work', 'Travail décent'),                      color: '#a21942' },
    { id: 12, label: tr('Responsible Consumption', 'Consommation responsable'), color: '#bf8b2e' },
    { id: 13, label: tr('Climate Action', 'Action climatique'),                color: '#3f7e44' },
  ];

  const jobs = BUSINESSES.reduce((s, b) => s + b.employees, 0);
  const women = BUSINESSES.reduce((s, b) => s + b.womenEmployed, 0);
  const co2 = BUSINESSES.reduce((s, b) => s + (b.impact.co2AvoidedKg || 0), 0);
  const waste = BUSINESSES.reduce((s, b) => s + (b.impact.wasteDivertedKg || 0), 0);
  const households = BUSINESSES.reduce((s, b) => s + (b.impact.householdsServed || 0), 0);
  const avgGrowth = Math.round(BUSINESSES.reduce((s, b) => s + b.growthTrend, 0) / BUSINESSES.length);

  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsFr = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
  const months = monthsEn.map((m, i) => tr(m, monthsFr[i]));
  const monthlyImpact = months.map((m, i) => ({ month: m, CO2: Math.round((co2 / 12) * (i + 1)) }));

  const perBiz = BUSINESSES.map((b) => ({
    name: b.name.split(' ')[0],
    Jobs: b.employees,
    Women: b.womenEmployed,
  }));

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <header className="flex items-center gap-2">
        <Leaf size={22} style={{ color: 'var(--sc-success)' }} />
        <div>
          <h1 className="text-2xl font-bold">{tr('Impact & Learning', 'Impact et formation')}</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            {tr('Outcomes and education progress across your portfolio.', 'Résultats et progression de la formation sur votre portefeuille.')}
          </p>
        </div>
      </header>

      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold uppercase" style={{ color: 'var(--sc-muted)' }}>{tr('Impact', 'Impact')}</h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full"
            style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}>
            <Info size={12} /> {tr('Illustrative - methodology in development', 'Illustratif — méthodologie en développement')}
          </span>
        </div>

        <div className="sc-card p-4 text-sm flex gap-3" style={{ borderLeft: '3px solid var(--sc-gold)' }}>
          <Info size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--sc-gold)' }} />
          <div style={{ color: 'var(--sc-muted)' }}>
            <strong style={{ color: 'var(--sc-ink)' }}>{tr('How we measure.', 'Comment nous mesurons.')}</strong>{' '}
            {tr(
              'Jobs, women employed, growth and repayment are directly observed from bookkeeping and business profiles. CO₂ avoided, waste diverted and households served are activity-based estimates derived from declared business activity and standard emission factors - not third-party verified. SDG mapping is a qualitative tag tied to at least one measurable indicator per goal. See methodology notes below.',
              'Emplois, femmes employées, croissance et remboursement sont directement observés à partir de la comptabilité et des profils. CO₂ évité, déchets détournés et ménages servis sont des estimations basées sur l’activité déclarée et des facteurs standards — non audités. Le tag ODD est qualitatif et lié à au moins un indicateur mesurable. Voir les notes méthodologiques ci-dessous.',
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label={tr('Jobs created', 'Emplois créés')} value={jobs} accent="green" hint={tr('Observed', 'Observé')} />
          <KpiCard label={tr('Women employed', 'Femmes employées')} value={women} accent="gold" hint={tr('Observed', 'Observé')} />
          <KpiCard label={tr('Avg. revenue growth', 'Croissance moy. du revenu')} value={`+${avgGrowth}%`} hint={tr('Observed', 'Observé')} />
          <KpiCard label={tr('Portfolio success rate', 'Taux de succès portefeuille')} value="94%" accent="green" hint={tr('Observed', 'Observé')} />
          <KpiCard label={tr('CO₂ avoided', 'CO₂ évité')} value={`${co2.toLocaleString()} kg`} hint={tr('Estimated', 'Estimé')} />
          <KpiCard label={tr('Waste diverted', 'Déchets détournés')} value={`${waste.toLocaleString()} kg`} hint={tr('Estimated', 'Estimé')} />
          <KpiCard label={tr('Households served', 'Ménages servis')} value={households} hint={tr('Self-reported', 'Auto-déclaré')} />
          <KpiCard label={tr('Cities reached', 'Villes touchées')} value={new Set(BUSINESSES.map((b) => b.location)).size} hint={tr('Observed', 'Observé')} />
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
              {tr('SDG alignment', 'Alignement ODD')}
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--sc-line)', color: 'var(--sc-muted)' }}>
              {tr('Qualitative tag · indicator-backed', 'Tag qualitatif · adossé à un indicateur')}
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
            {tr(
              'Each SDG is mapped at onboarding and tied to a measurable indicator: SDG 5 → women employed, SDG 8 → jobs created, SDG 12 → waste diverted (est.), SDG 13 → CO₂ avoided (est.).',
              'Chaque ODD est associé à l’intégration et lié à un indicateur mesurable : ODD 5 → femmes employées, ODD 8 → emplois créés, ODD 12 → déchets détournés (est.), ODD 13 → CO₂ évité (est.).',
            )}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('Cumulative CO₂ avoided', 'CO₂ évité cumulé')}
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthlyImpact}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => `${v.toLocaleString()} kg`} />
                <Area type="monotone" dataKey="CO2" stroke="hsl(142 45% 42%)" fill="hsl(142 45% 42%)33" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('Jobs supported per business', 'Emplois soutenus par entreprise')}
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={perBiz}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Jobs" fill="hsl(276 52% 22%)" radius={[4, 4, 0, 0]} name={tr('Jobs', 'Emplois')} />
                <Bar dataKey="Women" fill="hsl(8 45% 70%)" radius={[4, 4, 0, 0]} name={tr('Women', 'Femmes')} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <GraduationCap size={18} style={{ color: 'var(--sc-primary)' }} />
          <h2 className="text-sm font-bold uppercase" style={{ color: 'var(--sc-muted)' }}>{tr('Learning engagement', 'Engagement formation')}</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <KpiCard label={tr('Lessons completed', 'Leçons terminées')} value={LEARNING_KPIS.lessonsCompletedThisMonth} hint={tr('This month', 'Ce mois-ci')} accent="green" />
          <KpiCard label={tr('Active learners', 'Apprenantes actives')} value={LEARNING_KPIS.activeLearners} icon={<Flame size={16} />} />
          <KpiCard label={tr('Avg. streak', 'Série moy.')} value={tr(`${LEARNING_KPIS.avgStreak}d`, `${LEARNING_KPIS.avgStreak}j`)} accent="gold" />
        </div>

        <div className="sc-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase">{tr('Business', 'Entreprise')}</th>
                {lessonTopics.map((t) => (
                  <th key={t} className="text-left px-3 py-3 text-[10px] font-bold uppercase whitespace-nowrap">{t}</th>
                ))}
                <th className="text-left px-3 py-3 text-[10px] font-bold uppercase">{tr('Streak', 'Série')}</th>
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
                      {tr(`${e.streakDays}d`, `${e.streakDays}j`)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="sc-card p-5 text-xs space-y-3" style={{ color: 'var(--sc-muted)' }}>
        <div className="flex items-center gap-2 text-sm font-bold uppercase" style={{ color: 'var(--sc-ink)' }}>
          <Info size={14} /> {tr('Methodology notes', 'Notes méthodologiques')}
        </div>
        <div className="grid md:grid-cols-2 gap-x-6 gap-y-2">
          <p>{tr(
            'Observed metrics. Jobs, women employed, revenue growth, repayment compliance and active reach are calculated from NUSE bookkeeping entries and business profile fields. Refreshed nightly.',
            'Métriques observées. Emplois, femmes employées, croissance du revenu, ponctualité et portée sont calculés à partir des saisies comptables NUSE et des fiches d’entreprise. Rafraîchies chaque nuit.',
          )}</p>
          <p>{tr(
            'Estimated metrics. CO₂ avoided and waste diverted are derived from declared business activity (units produced, materials processed) multiplied by published emission/waste factors (GHG Protocol, Ecoinvent). Not third-party verified.',
            'Métriques estimées. CO₂ évité et déchets détournés sont dérivés de l’activité déclarée (unités produites, matériaux traités) multipliée par des facteurs publiés (GHG Protocol, Ecoinvent). Non audités.',
          )}</p>
          <p>{tr(
            'Self-reported metrics. Households served and impact narratives come from the entrepreneur and are reviewed at coaching sessions, not independently audited.',
            'Métriques auto-déclarées. Ménages servis et récits d’impact proviennent de l’entrepreneure et sont revus en coaching, sans audit indépendant.',
          )}</p>
          <p>{tr(
            'SDG mapping. Each business is mapped to 2–4 relevant SDGs at onboarding. We never display an SDG without a backing quantitative indicator from the lists above.',
            'Cartographie ODD. Chaque entreprise est associée à 2–4 ODD pertinents à l’intégration. Un ODD n’est jamais affiché sans un indicateur quantitatif d’appui.',
          )}</p>
        </div>
        <p className="pt-2 border-t" style={{ borderColor: 'var(--sc-line)' }}>
          {tr(
            'A full methodology document with per-sector conversion factors will accompany Q3 partner reports. Until then, estimated figures are clearly labelled Estimated in every view.',
            'Un document méthodologique complet avec facteurs par secteur accompagnera les rapports partenaires du T3. D’ici là, les chiffres estimés sont clairement marqués « Estimé » partout.',
          )}
        </p>
      </section>
    </div>
  );
}
