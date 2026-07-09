import { useShowcaseLang } from '../i18n';

export type TxnType = 'sale' | 'expense' | 'inventory' | 'payroll' | 'utility';
export type Txn = {
  id: string;
  date: string;
  type: TxnType;
  amount: number;
  category: string;
  description: string;
};

const today = new Date();
function daysAgo(d: number) {
  const t = new Date(today);
  t.setDate(t.getDate() - d);
  return t.toISOString().slice(0, 10);
}

export const SEED_TXNS: Txn[] = [
  { id: 't1',  date: daysAgo(0),  type: 'sale',      amount: 1240, category: 'Sales Revenue', description: 'Bulk order - Lomé Grand Marché' },
  { id: 't2',  date: daysAgo(0),  type: 'utility',   amount: 180,  category: 'Electricity',   description: 'Workshop power bill' },
  { id: 't3',  date: daysAgo(1),  type: 'sale',      amount: 860,  category: 'Sales Revenue', description: 'Walk-in orders' },
  { id: 't4',  date: daysAgo(1),  type: 'expense',   amount: 120,  category: 'Transportation', description: 'Delivery to Bè' },
  { id: 't5',  date: daysAgo(2),  type: 'inventory', amount: 3400, category: 'Raw Materials', description: 'Recycled fibre stock' },
  { id: 't6',  date: daysAgo(2),  type: 'sale',      amount: 1480, category: 'Sales Revenue', description: 'Catering supplier order' },
  { id: 't7',  date: daysAgo(3),  type: 'payroll',   amount: 4200, category: 'Wages',         description: 'Weekly wages - 3 staff' },
  { id: 't8',  date: daysAgo(3),  type: 'sale',      amount: 920,  category: 'Sales Revenue', description: 'Restaurant order' },
  { id: 't9',  date: daysAgo(4),  type: 'sale',      amount: 1110, category: 'Sales Revenue', description: 'Mixed retail' },
  { id: 't10', date: daysAgo(5),  type: 'utility',   amount: 95,   category: 'Water',         description: 'Workshop water' },
  { id: 't11', date: daysAgo(6),  type: 'sale',      amount: 1620, category: 'Sales Revenue', description: 'Wholesale order' },
  { id: 't12', date: daysAgo(7),  type: 'inventory', amount: 2100, category: 'Raw Materials', description: 'Bio-laminate film' },
  { id: 't13', date: daysAgo(8),  type: 'sale',      amount: 740,  category: 'Sales Revenue', description: 'Walk-in orders' },
  { id: 't14', date: daysAgo(9),  type: 'expense',   amount: 260,  category: 'Transportation', description: 'Fuel - delivery van' },
  { id: 't15', date: daysAgo(10), type: 'payroll',   amount: 4200, category: 'Wages',         description: 'Weekly wages - 3 staff' },
  { id: 't16', date: daysAgo(11), type: 'sale',      amount: 1320, category: 'Sales Revenue', description: 'Hotel supplier order' },
  { id: 't17', date: daysAgo(12), type: 'sale',      amount: 980,  category: 'Sales Revenue', description: 'Retail' },
  { id: 't18', date: daysAgo(14), type: 'inventory', amount: 2800, category: 'Raw Materials', description: 'Recycled fibre stock' },
  { id: 't19', date: daysAgo(15), type: 'sale',      amount: 1410, category: 'Sales Revenue', description: 'Wholesale order' },
  { id: 't20', date: daysAgo(17), type: 'utility',   amount: 175,  category: 'Electricity',   description: 'Workshop power bill' },
];

export const CATEGORY_BY_TYPE: Record<TxnType, string[]> = {
  sale: ['Sales Revenue', 'Wholesale', 'Retail', 'Catering'],
  expense: ['Transportation', 'Marketing', 'Office Supplies', 'Repairs', 'Other'],
  inventory: ['Raw Materials', 'Packaging', 'Resale Goods'],
  payroll: ['Wages', 'Bonus', 'Contractor'],
  utility: ['Electricity', 'Water', 'Internet', 'Rent'],
};

// FR translations for categories and common descriptions.
const CAT_FR: Record<string, string> = {
  'Sales Revenue': 'Chiffre d’affaires',
  Wholesale: 'Gros',
  Retail: 'Détail',
  Catering: 'Traiteur',
  Transportation: 'Transport',
  Marketing: 'Marketing',
  'Office Supplies': 'Fournitures bureau',
  Repairs: 'Réparations',
  Other: 'Autre',
  'Raw Materials': 'Matières premières',
  Packaging: 'Emballage',
  'Resale Goods': 'Marchandises',
  Wages: 'Salaires',
  Bonus: 'Prime',
  Contractor: 'Prestataire',
  Electricity: 'Électricité',
  Water: 'Eau',
  Internet: 'Internet',
  Rent: 'Loyer',
};

const DESC_FR: Record<string, string> = {
  'Bulk order - Lomé Grand Marché': 'Commande en gros — café Grand Marché Lomé',
  'Workshop power bill': 'Facture d’électricité atelier',
  'Walk-in orders': 'Commandes en boutique',
  'Delivery to Bè': 'Livraison à Bè',
  'Recycled fibre stock': 'Stock de fibres recyclées',
  'Catering supplier order': 'Commande fournisseur traiteur',
  'Weekly wages - 3 staff': 'Salaires hebdomadaires — 3 personnes',
  'Restaurant order': 'Commande restaurant',
  'Mixed retail': 'Détail mixte',
  'Workshop water': 'Eau atelier',
  'Wholesale order': 'Commande en gros',
  'Bio-laminate film': 'Film bio-laminé',
  'Fuel - delivery van': 'Carburant — fourgon de livraison',
  'Hotel supplier order': 'Commande fournisseur hôtel',
  Retail: 'Détail',
};

const TYPE_LABELS = {
  sale:      { en: 'Sale',      fr: 'Vente' },
  expense:   { en: 'Expense',   fr: 'Dépense' },
  inventory: { en: 'Inventory', fr: 'Stock' },
  payroll:   { en: 'Payroll',   fr: 'Paie' },
  utility:   { en: 'Utility',   fr: 'Service' },
} as const;

export function useTxnLabels() {
  const { lang } = useShowcaseLang();
  return {
    typeLabel: (t: TxnType) => TYPE_LABELS[t][lang],
    catLabel:  (c: string) => (lang === 'fr' ? CAT_FR[c] ?? c : c),
    descLabel: (d: string) => (lang === 'fr' ? DESC_FR[d] ?? d : d),
  };
}
