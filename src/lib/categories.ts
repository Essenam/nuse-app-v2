export interface CategoryItem {
  id: string;
  icon: string;
  labelKey: string;
}

export const businessTypes: CategoryItem[] = [
  { id: 'vegetables_fruits', icon: '🥬', labelKey: 'vegetables_fruits' },
  { id: 'fabric', icon: '🧵', labelKey: 'fabric' },
  { id: 'food_vendor', icon: '🍲', labelKey: 'food_vendor' },
  { id: 'sewing', icon: '✂️', labelKey: 'sewing' },
  { id: 'mobile_money', icon: '📱', labelKey: 'mobile_money' },
  { id: 'mixed_shop', icon: '🏪', labelKey: 'mixed_shop' },
  { id: 'fish_meat', icon: '🐟', labelKey: 'fish_meat' },
  { id: 'beauty', icon: '💇', labelKey: 'beauty' },
  { id: 'other', icon: '➕', labelKey: 'other' },
];

export const incomeCategories: CategoryItem[] = [
  { id: 'sales', icon: '💰', labelKey: 'sales' },
  { id: 'salary', icon: '💼', labelKey: 'salary' },
  { id: 'gift', icon: '🎁', labelKey: 'gift' },
  { id: 'other', icon: '➕', labelKey: 'other' },
];

export const expenseCategories: CategoryItem[] = [
  { id: 'transport', icon: '🚕', labelKey: 'transport' },
  { id: 'food', icon: '🍲', labelKey: 'food' },
  { id: 'supplies', icon: '📦', labelKey: 'supplies' },
  { id: 'rent', icon: '🏠', labelKey: 'rent' },
  { id: 'phone_bill', icon: '📞', labelKey: 'phone_bill' },
  { id: 'other', icon: '➕', labelKey: 'other' },
];

export const workLocations: CategoryItem[] = [
  { id: 'central_market', icon: '🏬', labelKey: 'central_market' },
  { id: 'roadside', icon: '🛣️', labelKey: 'roadside' },
  { id: 'at_home', icon: '🏠', labelKey: 'at_home' },
  { id: 'other_place', icon: '📍', labelKey: 'other_place' },
];
