

# Onboarding + Icon-Based Categories (Data-Driven, No Hardcoding)

## Overview
Add a visual onboarding wizard after signup and replace the category dropdown on Record with tappable icon cards. All business types, categories, and locations are defined as data arrays in a single config file — nothing hardcoded in components.

## Architecture

### New file: `src/lib/categories.ts` — Single source of truth
All business types, income/expense categories, and work locations defined as typed arrays with emoji icons and i18n keys:

```text
// Example structure (not hardcoded in components)
{ id: 'vegetables_fruits', icon: '🥬', labelKey: 'vegetables_fruits' }
{ id: 'fabric', icon: '🧵', labelKey: 'fabric' }
...
```

Categories for income/expense also defined here with icons. Easy to add/remove without touching any component.

### New file: `src/pages/Onboarding.tsx`
- 2-step wizard: (1) Pick business activities (multi-select icon grid), (2) Pick work location (single-select chips)
- Reads business types & locations from `categories.ts`
- Saves to `UserProfile.businessTypes[]` and `UserProfile.workLocation`
- Shows after signup, before dashboard

### Updated: `src/lib/storage.ts`
- `UserProfile` adds `businessTypes: string[]`, `workLocation: string`, `onboardingComplete: boolean`
- Backward-compatible with existing `businessType` field
- `hasCompletedOnboarding()` helper

### Updated: `src/pages/Record.tsx`
- Replace `<Select>` dropdown with a 2-column icon card grid from `categories.ts`
- Category is **optional** — user can just enter amount and save
- Remove hardcoded `incomeCategories` / `expenseCategories` arrays (use `categories.ts`)

### Updated: `src/pages/Login.tsx`
- Remove `businessType` text input from signup form
- After signup → redirect to `/onboarding`

### Updated: `src/App.tsx`
- Add `/onboarding` route
- Redirect to onboarding if not completed after login

### Updated: `src/lib/i18n.ts`
- Add ~20 new keys for business types, locations, onboarding prompts in en/fr/ewe
- Keys: `vegetables_fruits`, `fabric`, `food_vendor`, `sewing`, `mobile_money`, `mixed_shop`, `fish_meat`, `central_market`, `roadside`, `at_home`, `other_place`, `whatDoYouSell`, `selectActivities`, `whereDoYouWork`, `next`, `finish`, `skipCategory`

### Files changed
- `src/lib/categories.ts` — **new** (data-driven config)
- `src/pages/Onboarding.tsx` — **new**
- `src/lib/storage.ts` — UserProfile fields
- `src/pages/Login.tsx` — remove businessType input
- `src/App.tsx` — onboarding route + redirect
- `src/pages/Record.tsx` — icon grid categories
- `src/lib/i18n.ts` — new translation keys

