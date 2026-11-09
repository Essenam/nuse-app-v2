// User business summary Excel export using SheetJS (xlsx).
import * as XLSX from 'xlsx';

interface Transaction {
  date: string;
  type: string;
  category: string;
  amount: number | string;
  description?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  sales: 'Ventes', salary: 'Salaire', gift: 'Cadeau', transport: 'Transport',
  food: 'Nourriture', supplies: 'Fournitures', rent: 'Loyer',
  phone_bill: 'Facture téléphone', savings: 'Épargne',
  home_withdrawal: 'Retrait domicile', mixed_shop: 'Boutique Mixte',
  biz_mixed_shop: 'Boutique Mixte', other: 'Autre',
};

const LABELS = {
  fr: {
    sheetTitle: 'Transactions',
    summarySheet: 'Résumé',
    colDate: 'Date', colType: 'Type', colCat: 'Catégorie',
    colAmount: 'Montant (CFA)', colNote: 'Note',
    typeSale: 'Vente', typeExpense: 'Dépense', typeSavings: 'Épargne',
    sales: 'Ventes totales', expenses: 'Dépenses totales',
    balance: 'Solde', savings: 'Épargne totale',
  },
  en: {
    sheetTitle: 'Transactions',
    summarySheet: 'Summary',
    colDate: 'Date', colType: 'Type', colCat: 'Category',
    colAmount: 'Amount (CFA)', colNote: 'Note',
    typeSale: 'Sale', typeExpense: 'Expense', typeSavings: 'Savings',
    sales: 'Total Sales', expenses: 'Total Expenses',
    balance: 'Balance', savings: 'Total Savings',
  },
};

function catLabel(key: string, custom: Record<string, string> = {}): string {
  if (custom[key]) return custom[key];
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  if (key.startsWith('biz_')) return CATEGORY_LABELS[key.replace('biz_', '')] ?? key;
  return key;
}

export function generateUserReportXlsx(
  userName: string,
  transactions: Transaction[],
  customCategoryLabels: Record<string, string> = {},
  lang: 'fr' | 'en' = 'fr',
) {
  const L = LABELS[lang] ?? LABELS.fr;
  const wb = XLSX.utils.book_new();

  const typeLabel = (type: string) => {
    if (type === 'income')  return L.typeSale;
    if (type === 'expense') return L.typeExpense;
    if (type === 'savings') return L.typeSavings;
    return type;
  };

  // ── Transactions sheet ──────────────────────────────────────
  const sorted = transactions.slice().sort((a, b) => b.date.localeCompare(a.date));
  const rows = sorted.map(tx => ({
    [L.colDate]:   tx.date,
    [L.colType]:   typeLabel(tx.type),
    [L.colCat]:    catLabel(tx.category || '', customCategoryLabels),
    [L.colAmount]: Number(tx.amount),
    [L.colNote]:   tx.description || '',
  }));
  const txSheet = XLSX.utils.json_to_sheet(rows);
  // Column widths
  txSheet['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 20 }, { wch: 16 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, txSheet, L.sheetTitle);

  // ── Summary sheet ───────────────────────────────────────────
  const sales    = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expenses = transactions.filter(t => t.type === 'expense' && t.category !== 'savings').reduce((s, t) => s + Number(t.amount), 0);
  const savings  = transactions.filter(t => t.type === 'savings' || t.category === 'savings').reduce((s, t) => s + Number(t.amount), 0);
  const summaryData = [
    { Indicateur: L.sales,    'CFA': sales },
    { Indicateur: L.expenses, 'CFA': expenses },
    { Indicateur: L.balance,  'CFA': sales - expenses },
    { Indicateur: L.savings,  'CFA': savings },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 22 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, L.summarySheet);

  const filename = `nuse-rapport-${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}
