import { Link } from 'react-router-dom';
import { ArrowRight, User, Briefcase, Shield, Network, BookOpen, Wallet, BarChart3, GraduationCap, BookMarked } from 'lucide-react';
import logo from '@/assets/logo.png';
import { ShowcaseLangToggle, useShowcaseLang } from '../i18n';

export default function Landing() {
  const { tr } = useShowcaseLang();

  const dataDictionary = [
    { term: tr('Entrepreneur', 'Entrepreneure'), def: tr('A woman business owner using the Nuse app to track sales, expenses, and learning.', 'Une dirigeante d’entreprise qui utilise l’app Nuse pour suivre ventes, dépenses et formation.') },
    { term: tr('Partner', 'Partenaire'), def: tr('An organization (MFI, NGO, cooperative, program) that finances, coaches, or supports entrepreneurs.', 'Une organisation (IMF, ONG, coopérative, programme) qui finance, accompagne ou soutient les entrepreneures.') },
    { term: tr('Transaction', 'Transaction'), def: tr('A single income or expense entry logged manually, by voice, or by photo.', 'Une entrée de revenu ou de dépense saisie à la main, par voix ou par photo.') },
    { term: tr('Days tracked', 'Jours suivis'), def: tr('Distinct calendar days on which the entrepreneur logged at least one transaction.', 'Jours calendaires distincts où l’entrepreneure a saisi au moins une transaction.') },
    { term: tr('Cash-flow', 'Trésorerie'), def: tr('Money in minus money out, grouped by day, week, or month from the entrepreneur’s own entries.', 'Entrées d’argent moins sorties, par jour, semaine ou mois, à partir des saisies.') },
    { term: tr('Health score', 'Score de santé'), def: tr('A 0–100 indicator of business stability based on cash-flow regularity and trend.', 'Indicateur 0–100 de stabilité, basé sur la régularité et la tendance de trésorerie.') },
    { term: tr('Growth trend', 'Tendance de croissance'), def: tr('Month-over-month revenue change, expressed as a percentage.', 'Variation mensuelle du revenu, en pourcentage.') },
    { term: tr('Repayment compliance', 'Ponctualité de remboursement'), def: tr('Share of scheduled loan repayments made on time, where loan history exists.', 'Part des remboursements planifiés effectués à l’heure, lorsque l’historique existe.') },
    { term: tr('NUSE Score', 'Score NUSE'), def: tr('Composite creditworthiness score (0–850) blending cash-flow, savings, learning, and repayment signals. Launching with MFI partners.', 'Score composite de solvabilité (0–850) combinant trésorerie, épargne, formation et remboursement. Lancement avec les partenaires IMF.') },
    { term: tr('Pipeline', 'Pipeline'), def: tr('Entrepreneurs a partner is following toward a financing decision, grouped by readiness.', 'Entrepreneures suivies vers une décision de financement, groupées par maturité.') },
    { term: tr('Readiness', 'Maturité'), def: tr('Stage of an entrepreneur in the pipeline: tracking, building, or ready for financing.', 'Étape d’une entrepreneure dans le pipeline : suivi, construction ou prête à financer.') },
    { term: tr('Loan ready', 'Prête au prêt'), def: tr('An entrepreneur with 90+ days of consistent tracking and a healthy profile.', 'Une entrepreneure avec 90+ jours de suivi régulier et un profil sain.') },
    { term: tr('Transparency view', 'Vue de transparence'), def: tr('The screen where the entrepreneur sees exactly what data is shared with their partner.', 'L’écran où l’entrepreneure voit exactement ce qui est partagé avec son partenaire.') },
    { term: tr('Impact report', 'Rapport d’impact'), def: tr('Aggregated portfolio outcomes — revenue lift, learning progress, loans enabled — for a partner.', 'Résultats agrégés du portefeuille — gains de revenu, progression formation, prêts rendus possibles — pour un partenaire.') },
  ];

  const partnerTypes = [
    tr('Microfinance institutions', 'Institutions de microfinance'),
    tr('Community banks', 'Banques communautaires'),
    tr('Women’s entrepreneurship programs', 'Programmes d’entrepreneuriat féminin'),
    tr('NGOs', 'ONG'),
    tr('Cooperatives', 'Coopératives'),
    tr('Impact investors', 'Investisseurs d’impact'),
    tr('Accelerators & incubators', 'Accélérateurs & incubateurs'),
    tr('Development organizations', 'Organisations de développement'),
  ];

  const features = [
    { icon: BookOpen, title: tr('Smart bookkeeping', 'Comptabilité intelligente'), body: tr('Manual today - voice and photo entry coming next. Every sale and expense becomes clean data.', 'Manuel aujourd’hui — voix et photo bientôt. Chaque vente et dépense devient une donnée propre.') },
    { icon: BarChart3, title: tr('Business insights', 'Analyses business'), body: tr('Plain-language summaries based on the entrepreneur’s real numbers.', 'Résumés en langage simple à partir des chiffres réels.') },
    { icon: GraduationCap, title: tr('Learning that fits', 'Une formation adaptée'), body: tr('Short, practical lessons tied to what the business actually needs.', 'Leçons courtes et concrètes liées aux besoins réels de l’activité.') },
    { icon: Wallet, title: tr('Financing readiness', 'Prête à être financée'), body: tr('A reliable credit profile built from 90+ days of daily activity.', 'Un profil de crédit fiable construit en 90+ jours d’activité quotidienne.') },
    { icon: Shield, title: tr('Transparency by default', 'Transparence par défaut'), body: tr('Entrepreneurs see exactly what is shared with their partner.', 'Les entrepreneures voient exactement ce qui est partagé avec leur partenaire.') },
    { icon: Network, title: tr('Partner connectivity', 'Connectivité partenaire'), body: tr('A unified data layer for the organizations supporting them.', 'Une couche de données unifiée pour les organisations qui les accompagnent.') },
  ];

  return (
    <div className="min-h-screen">
      <nav className="flex items-center justify-between px-6 lg:px-12 py-5">
        <div className="flex items-center gap-2">
          <img src={logo} alt="Nuse" className="w-9 h-9 object-contain rounded-lg" draggable={false} />
          <div>
            <div className="font-bold leading-none">Nuse</div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--sc-muted)' }}>
              {tr('Investor demo', 'Démo investisseur')}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ShowcaseLangToggle />
          <Link to="/showcase/ecosystem" className="text-sm font-semibold" style={{ color: 'var(--sc-primary)' }}>
            {tr('How it works', 'Comment ça marche')}
          </Link>
        </div>
      </nav>

      <header className="px-6 lg:px-12 pt-8 lg:pt-16 pb-12 max-w-6xl mx-auto text-center">
        <span
          className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
          style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}
        >
          {tr('The ecosystem operating system for entrepreneurship', 'Le système d’exploitation de l’écosystème entrepreneurial')}
        </span>
        <h1 className="text-4xl lg:text-6xl font-bold mt-4 leading-tight" style={{ color: 'var(--sc-primary)' }}>
          {tr('Nuse turns daily business activity into', 'Nuse transforme l’activité quotidienne en')}{' '}
          <span style={{ color: 'var(--sc-gold)' }}>{tr('structured financial intelligence', 'intelligence financière structurée')}</span>.
        </h1>
        <p className="mt-5 text-lg max-w-2xl mx-auto" style={{ color: 'var(--sc-muted)' }}>
          {tr(
            'Entrepreneurs grow with simple bookkeeping, clear insights, and practical learning. Partner organizations gain portfolio visibility, impact measurement, and earlier risk signals - through one connected platform.',
            'Les entrepreneures grandissent grâce à une comptabilité simple, des analyses claires et une formation pratique. Les organisations partenaires gagnent en visibilité, en mesure d’impact et en signaux de risque précoces — sur une plateforme connectée.',
          )}
        </p>
      </header>

      <section className="px-6 lg:px-12 pb-16 max-w-6xl mx-auto grid md:grid-cols-2 gap-5">
        <Link
          to="/showcase/app"
          className="group sc-card p-8 hover:shadow-xl transition-all flex flex-col"
          style={{ background: 'linear-gradient(135deg,hsl(276 52% 22%),hsl(276 52% 32%))', borderColor: 'transparent', color: '#fff' }}
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
            style={{ background: 'rgba(255,255,255,.12)' }}
          >
            <User size={22} />
          </div>
          <h2 className="text-2xl font-bold">{tr('Entrepreneur Portal', 'Portail entrepreneure')}</h2>
          <p className="mt-2 text-sm opacity-85">
            {tr(
              "Mobile-first experience for business owners - bookkeeping, insights, learning, financing readiness, and a transparent view of what's shared with their partner.",
              'Expérience mobile pour les dirigeantes — comptabilité, analyses, formation, préparation au financement et vue transparente de ce qui est partagé avec leur partenaire.',
            )}
          </p>
          <span className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-bold group-hover:gap-3 transition-all">
            {tr('Open the app', 'Ouvrir l’app')} <ArrowRight size={16} />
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
            {tr('Partner Dashboard', 'Tableau de bord partenaire')}
          </h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--sc-muted)' }}>
            {tr(
              'Portfolio, risk monitoring, insights, and impact reporting for the organizations that finance, coach, and support entrepreneurs.',
              'Portefeuille, suivi des risques, analyses et reporting d’impact pour les organisations qui financent, accompagnent et soutiennent les entrepreneures.',
            )}
          </p>
          <span
            className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-bold group-hover:gap-3 transition-all"
            style={{ color: 'var(--sc-primary)' }}
          >
            {tr('Open the dashboard', 'Ouvrir le tableau de bord')} <ArrowRight size={16} />
          </span>
        </Link>
      </section>

      <section className="px-6 lg:px-12 py-16" style={{ background: '#fff' }}>
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center" style={{ color: 'var(--sc-primary)' }}>
            {tr('One platform, two experiences, one ecosystem', 'Une plateforme, deux expériences, un écosystème')}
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
          {tr('Built for', 'Conçu pour')}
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

      <section className="px-6 lg:px-12 py-16" style={{ background: '#fff' }}>
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center gap-2">
            <BookMarked size={18} style={{ color: 'var(--sc-primary)' }} />
            <span className="text-xs uppercase font-bold tracking-wider" style={{ color: 'var(--sc-muted)' }}>
              {tr('Data dictionary', 'Dictionnaire des données')}
            </span>
          </div>
          <h2 className="text-3xl font-bold text-center mt-2" style={{ color: 'var(--sc-primary)' }}>
            {tr("How we define the things you'll see", 'Comment nous définissons ce que vous verrez')}
          </h2>
          <p className="text-center text-sm mt-2 max-w-2xl mx-auto" style={{ color: 'var(--sc-muted)' }}>
            {tr(
              'A shared vocabulary so entrepreneurs, partners, and investors read the same numbers the same way.',
              'Un vocabulaire commun pour que les entrepreneures, partenaires et investisseurs lisent les mêmes chiffres de la même façon.',
            )}
          </p>
          <div className="mt-8 grid md:grid-cols-2 gap-3">
            {dataDictionary.map((d) => (
              <div
                key={d.term}
                className="p-4 rounded-xl flex gap-3"
                style={{ background: 'var(--sc-ivory)', border: '1px solid var(--sc-line)' }}
              >
                <div className="shrink-0 w-1 rounded-full" style={{ background: 'var(--sc-gold)' }} />
                <div>
                  <div className="font-bold text-sm" style={{ color: 'var(--sc-primary)' }}>
                    {d.term}
                  </div>
                  <div className="text-sm mt-0.5" style={{ color: 'var(--sc-muted)' }}>
                    {d.def}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs" style={{ borderColor: 'var(--sc-line)', color: 'var(--sc-muted)' }}>
        © Nuse — {tr('sample demo data, illustrative only.', 'données de démonstration, à titre illustratif uniquement.')}
      </footer>
    </div>
  );
}
