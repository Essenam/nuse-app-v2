import { useShowcaseLang } from '../i18n';

const t = (en: string, fr: string) => ({ en, fr });

export type LearningTopic = {
  id: string;
  title: { en: string; fr: string };
  lessons: number;
  progress: number;
  summary: { en: string; fr: string };
};

export const LEARNING_TOPICS: LearningTopic[] = [
  { id: 'l1', title: t('Bookkeeping Basics', 'Bases de la comptabilité'),       lessons: 6, progress: 100, summary: t('Record sales and expenses consistently every day.', 'Enregistrer ventes et dépenses chaque jour.') },
  { id: 'l2', title: t('Cash Flow Management', 'Gestion de trésorerie'),         lessons: 5, progress: 80,  summary: t('Plan for incoming and outgoing money, avoid cash crunches.', 'Anticiper les entrées et sorties d’argent, éviter les ruptures de trésorerie.') },
  { id: 'l3', title: t('Inventory Management', 'Gestion du stock'),              lessons: 4, progress: 50,  summary: t('Buy what you sell, track what you store.', 'Acheter ce qui se vend, suivre ce qui est stocké.') },
  { id: 'l4', title: t('Pricing Strategy', 'Stratégie de prix'),                 lessons: 4, progress: 25,  summary: t('Set prices that cover costs and reward your work.', 'Fixer des prix qui couvrent les coûts et valorisent votre travail.') },
  { id: 'l5', title: t('Financing Readiness', 'Préparation au financement'),     lessons: 5, progress: 60,  summary: t('Be ready when a partner is ready to invest in you.', 'Soyez prête quand un partenaire est prêt à investir.') },
  { id: 'l6', title: t('Business Growth Planning', 'Planification de croissance'), lessons: 5, progress: 20, summary: t('Choose growth that you can sustain.', 'Choisir une croissance durable.') },
  { id: 'l7', title: t('Marketing Fundamentals', 'Bases du marketing'),          lessons: 4, progress: 0,   summary: t('Find your customer and keep them coming back.', 'Trouver vos clients et les fidéliser.') },
];

export function useLearningTopics() {
  const { lang } = useShowcaseLang();
  return LEARNING_TOPICS.map((tp) => ({
    id: tp.id,
    title: tp.title[lang],
    lessons: tp.lessons,
    progress: tp.progress,
    summary: tp.summary[lang],
  }));
}
