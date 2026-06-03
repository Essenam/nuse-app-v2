import { Smartphone, Database, BookOpen, Building2, Rocket, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import logo from '@/assets/logo.png';
import { ShowcaseLangToggle, useShowcaseLang } from '../i18n';

export default function Ecosystem() {
  const { tr } = useShowcaseLang();
  const steps = [
    { n: 1, icon: Smartphone, title: tr('Entrepreneur records activity', 'L’entrepreneure enregistre son activité'), body: tr('Daily sales, expenses, inventory - captured manually, by voice, or by photo.', 'Ventes, dépenses, stock — saisis à la main, par la voix ou par photo.') },
    { n: 2, icon: Database, title: tr('Nuse organizes and analyzes', 'Nuse organise et analyse'), body: tr('Activity is structured into clean books, KPIs, and insights - in real time.', 'L’activité est structurée en comptabilité propre, indicateurs et analyses — en temps réel.') },
    { n: 3, icon: BookOpen, title: tr('Entrepreneur receives value', 'L’entrepreneure reçoit de la valeur'), body: tr('Bookkeeping, financial insights, and learning - tailored to their numbers.', 'Comptabilité, analyses financières et formation — adaptées à ses chiffres.') },
    { n: 4, icon: Building2, title: tr('Partner organizations gain visibility', 'Les organisations partenaires gagnent en visibilité'), body: tr('Portfolio dashboards, risk monitoring, and impact reporting - without spreadsheets.', 'Tableaux de bord, suivi des risques et reporting d’impact — sans tableurs.') },
    { n: 5, icon: Rocket, title: tr('New opportunities unlocked', 'De nouvelles opportunités s’ouvrent'), body: tr('Financing readiness, follow-on capital, and business growth support, earned through data.', 'Préparation au financement, capital complémentaire et soutien à la croissance — mérités par les données.') },
  ];

  return (
    <div className="min-h-screen">
      <nav className="flex items-center justify-between px-6 lg:px-12 py-5">
        <Link to="/showcase" className="flex items-center gap-2">
          <img src={logo} alt="Nuse" className="w-9 h-9 object-contain rounded-lg" draggable={false} />
          <div className="font-bold">Nuse</div>
        </Link>
        <div className="flex items-center gap-2">
          <ShowcaseLangToggle />
          <Link to="/showcase/app" className="sc-btn-ghost text-sm">{tr('Entrepreneur view', 'Vue entrepreneure')}</Link>
          <Link to="/showcase/partner" className="sc-btn text-sm">{tr('Partner view', 'Vue partenaire')}</Link>
        </div>
      </nav>

      <header className="px-6 lg:px-12 pt-10 pb-10 max-w-5xl mx-auto text-center">
        <h1 className="text-4xl lg:text-5xl font-bold" style={{ color: 'var(--sc-primary)' }}>
          {tr('How Nuse connects the ecosystem', 'Comment Nuse connecte l’écosystème')}
        </h1>
        <p className="mt-4 text-lg" style={{ color: 'var(--sc-muted)' }}>
          {tr('From daily activity to financial intelligence to portfolio visibility and growth opportunities.', 'De l’activité quotidienne à l’intelligence financière, jusqu’à la visibilité du portefeuille et aux opportunités de croissance.')}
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
                  {tr(`Step ${s.n}`, `Étape ${s.n}`)}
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
