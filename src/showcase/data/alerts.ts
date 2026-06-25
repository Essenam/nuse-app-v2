// Activity feed across the portfolio. Deterministic, newest-first.
import { useShowcaseLang } from '../i18n';

export type AlertType = 'payment' | 'lesson' | 'insight' | 'risk' | 'onboarding' | 'milestone';

export type Alert = {
  id: string;
  businessId: string;
  type: AlertType;
  text: { en: string; fr: string };
  hoursAgo: number;
  severity?: 'low' | 'medium' | 'high';
};

const a = (en: string, fr: string) => ({ en, fr });

export const ALERTS: Alert[] = [
  { id: 'a01', businessId: 'shebuild',     type: 'risk',       text: a('6 weeks of negative cash flow detected', '6 semaines de trésorerie négative détectées'), hoursAgo: 1,  severity: 'high' },
  { id: 'a02', businessId: 'solar-sisters',type: 'payment',    text: a('Loan payment received - GHS 11,800', 'Remboursement reçu — 11 800 CFA'),               hoursAgo: 3 },
  { id: 'a03', businessId: 'ecopack',      type: 'lesson',     text: a('Owner completed "Pricing fundamentals"', 'La dirigeante a terminé « Bases du pricing »'), hoursAgo: 5 },
  { id: 'a04', businessId: 'green-harvest',type: 'insight',    text: a('Profit margin reached 32% (vs 25% benchmark)', 'Marge bénéficiaire à 32 % (vs 25 % de référence)'), hoursAgo: 7 },
  { id: 'a05', businessId: 'fresh-foods',  type: 'risk',       text: a('Inventory growing 1.5× faster than sales', 'Stock progresse 1,5× plus vite que les ventes'), hoursAgo: 9,  severity: 'medium' },
  { id: 'a06', businessId: 'shebuild',     type: 'risk',       text: a('Next payment due in 2 days', 'Prochain paiement dans 2 jours'),             hoursAgo: 14, severity: 'high' },
  { id: 'a07', businessId: 'ecopack',      type: 'payment',    text: a('Loan payment received - GHS 9,500', 'Remboursement reçu — 9 500 CFA'),      hoursAgo: 18 },
  { id: 'a08', businessId: 'green-harvest',type: 'milestone',  text: a('Reached 320 households served', 'Cap des 320 ménages servis franchi'),          hoursAgo: 22 },
  { id: 'a09', businessId: 'solar-sisters',type: 'lesson',     text: a('Team completed "Cash-flow management"', 'L’équipe a terminé « Gestion de trésorerie »'), hoursAgo: 28 },
  { id: 'a10', businessId: 'fresh-foods',  type: 'risk',       text: a('3 missed daily bookkeeping entries', '3 saisies comptables quotidiennes manquées'), hoursAgo: 30, severity: 'medium' },
  { id: 'a11', businessId: 'ecopack',      type: 'insight',    text: a('Transportation costs up 10% this month', 'Coûts de transport en hausse de 10 % ce mois-ci'), hoursAgo: 36, severity: 'low' },
  { id: 'a12', businessId: 'green-harvest',type: 'payment',    text: a('Loan payment received - GHS 13,500', 'Remboursement reçu — 13 500 CFA'),     hoursAgo: 44 },
  { id: 'a13', businessId: 'shebuild',     type: 'lesson',     text: a('Owner started "Cash-flow recovery" path', 'La dirigeante a commencé « Redresser la trésorerie »'), hoursAgo: 50 },
  { id: 'a14', businessId: 'solar-sisters',type: 'milestone',  text: a('540 households now served with solar', '540 ménages désormais alimentés en solaire'),   hoursAgo: 60 },
  { id: 'a15', businessId: 'ecopack',      type: 'insight',    text: a('Repeat-customer share rose to 41%', 'Part des clients fidèles passée à 41 %'),      hoursAgo: 70 },
  { id: 'a16', businessId: 'fresh-foods',  type: 'payment',    text: a('Loan payment received - GHS 6,400', 'Remboursement reçu — 6 400 CFA'),      hoursAgo: 78 },
  { id: 'a17', businessId: 'green-harvest',type: 'lesson',     text: a('Owner completed "Inventory planning"', 'La dirigeante a terminé « Planification du stock »'),   hoursAgo: 90 },
  { id: 'a18', businessId: 'ecopack',      type: 'onboarding', text: a('New supplier added to records', 'Nouveau fournisseur ajouté'),          hoursAgo: 100 },
  { id: 'a19', businessId: 'shebuild',     type: 'insight',    text: a('Margins below sector benchmark', 'Marges sous la référence sectorielle'),         hoursAgo: 110, severity: 'medium' },
  { id: 'a20', businessId: 'solar-sisters',type: 'milestone',  text: a('18,900 kg CO₂ avoided to date', '18 900 kg de CO₂ évités à ce jour'),          hoursAgo: 130 },
];

export function useAlertText() {
  const { lang } = useShowcaseLang();
  return (alert: Alert) => alert.text[lang];
}
