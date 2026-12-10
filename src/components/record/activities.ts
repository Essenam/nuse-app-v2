export type InputMethod = 'voice' | 'manual' | 'photo';
export type TxType = 'income' | 'expense';
export type ActivityId = 'sale' | 'business_expense' | 'home_withdrawal' | 'savings';

/* -------------------------------------------------------------------------- */
/*  Activity type definitions                                                  */
/* -------------------------------------------------------------------------- */

export interface ActivityDef {
  id: ActivityId;
  labelKey: string;
  subtitleKey: string;
  colorBg: string;
  colorBorder: string;
  colorText: string;
  iconEmoji: string;
  txType: TxType;
  prefillCategory: string;
  /** When true: hide category grid, just amount + optional note */
  simpleMode: boolean;
}

export const ACTIVITIES: ActivityDef[] = [
  {
    id: 'sale',
    labelKey: 'activitySale',
    subtitleKey: 'activitySaleDesc',
    colorBg: 'bg-success/10',
    colorBorder: 'border-success/30',
    colorText: 'text-success',
    iconEmoji: '💰',
    txType: 'income',
    prefillCategory: 'sales',
    simpleMode: false,
  },
  {
    id: 'business_expense',
    labelKey: 'activityExpense',
    subtitleKey: 'activityExpenseDesc',
    colorBg: 'bg-destructive/10',
    colorBorder: 'border-destructive/30',
    colorText: 'text-destructive',
    iconEmoji: '💸',
    txType: 'expense',
    prefillCategory: '',
    simpleMode: false,
  },
  {
    id: 'home_withdrawal',
    labelKey: 'activityHome',
    subtitleKey: 'activityHomeDesc',
    colorBg: 'bg-warning/10',
    colorBorder: 'border-warning/30',
    colorText: 'text-warning',
    iconEmoji: '🏠',
    txType: 'expense',
    prefillCategory: 'home_withdrawal',
    simpleMode: true,
  },
  {
    id: 'savings',
    labelKey: 'activitySavings',
    subtitleKey: 'activitySavingsDesc',
    colorBg: 'bg-primary/10',
    colorBorder: 'border-primary/30',
    colorText: 'text-primary',
    iconEmoji: '🏦',
    txType: 'expense',
    prefillCategory: 'savings',
    simpleMode: true,
  },
];
