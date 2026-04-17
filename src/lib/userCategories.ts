import { CategoryItem, businessTypes, incomeCategories, expenseCategories } from './categories';

const KEY = (userId: string, type: 'income' | 'expense') => `nuse:userCats:${userId}:${type}`;

export interface StoredCustomCategory {
  id: string;
  icon: string;
  label: string; // raw label (not a translation key)
}

function readStored(userId: string, type: 'income' | 'expense'): StoredCustomCategory[] {
  try {
    const raw = localStorage.getItem(KEY(userId, type));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeStored(userId: string, type: 'income' | 'expense', items: StoredCustomCategory[]) {
  localStorage.setItem(KEY(userId, type), JSON.stringify(items));
}

/**
 * Income categories = generic income + one per business_type from onboarding + user-added.
 * Expense categories = generic expense + user-added.
 * Custom (user-added) items have labelKey === their literal label (i18n falls back to the key).
 */
export function getCategoriesFor(
  type: 'income' | 'expense',
  userId: string | undefined,
  businessTypeIds: string[] | null | undefined,
): CategoryItem[] {
  const base: CategoryItem[] = type === 'income' ? [...incomeCategories] : [...expenseCategories];

  let businessDerived: CategoryItem[] = [];
  if (type === 'income' && businessTypeIds?.length) {
    businessDerived = businessTypes
      .filter((bt) => businessTypeIds.includes(bt.id))
      .map((bt) => ({ id: `biz_${bt.id}`, icon: bt.icon, labelKey: bt.labelKey }));
  }

  const userCustom: CategoryItem[] = userId
    ? readStored(userId, type).map((c) => ({ id: c.id, icon: c.icon, labelKey: c.label }))
    : [];

  // Merge, dedupe by id, keep "other" last
  const map = new Map<string, CategoryItem>();
  [...businessDerived, ...base, ...userCustom].forEach((c) => {
    if (!map.has(c.id)) map.set(c.id, c);
  });
  const merged = Array.from(map.values());
  const other = merged.find((c) => c.id === 'other');
  const rest = merged.filter((c) => c.id !== 'other');
  return other ? [...rest, other] : merged;
}

export function addUserCategory(
  userId: string,
  type: 'income' | 'expense',
  cat: { icon: string; label: string },
): CategoryItem {
  const items = readStored(userId, type);
  const id = `custom_${Date.now()}`;
  const newItem: StoredCustomCategory = { id, icon: cat.icon || '➕', label: cat.label.trim() };
  items.push(newItem);
  writeStored(userId, type, items);
  return { id, icon: newItem.icon, labelKey: newItem.label };
}
