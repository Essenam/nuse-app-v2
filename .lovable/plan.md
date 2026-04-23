

## Goal
When a transaction has no specific category or description, display a friendly fallback like **"Expense 23.04.2026"** or **"Income 23.04.2026"** instead of the literal word "other".

## Where the fallback is rendered
Three places use `'other'` / `t('other')` as a label fallback:

1. `src/pages/Record.tsx` line 852 — "Today's entries" list on Record page
2. `src/pages/History.tsx` line 102 — main label on each row
3. `src/pages/History.tsx` line 109 — secondary line (date · category)

The category itself is still saved as `'other'` in the DB (line 303 in Record.tsx) — that's fine, we only change how it's *displayed*.

## Implementation

Add a small helper that returns the fallback label:

```ts
// New i18n keys
income: { en: 'Income', fr: 'Revenu', ew: 'Gakpɔkpɔ' }
expense: { en: 'Expense', fr: 'Dépense', ew: 'Gazazã' }

// Helper inline (no new file — used twice)
const fallbackLabel = (tx) =>
  `${t(tx.type)} ${new Date(tx.date).toLocaleDateString()}`;
```

### `src/pages/Record.tsx` (line 852)
Replace:
```ts
const label = cat ? t(cat.labelKey) : tx.description || tx.category || t('other');
```
with:
```ts
const isOther = !cat && (!tx.category || tx.category === 'other');
const label = cat
  ? t(cat.labelKey)
  : tx.description?.trim() || (isOther ? `${t(tx.type)} ${new Date(tx.date).toLocaleDateString()}` : tx.category);
```

### `src/pages/History.tsx` (lines 102 & 109)
- **Line 102** (main label): show `tx.description` if set, else the matched category translation, else the `Expense/Income DD.MM.YYYY` fallback.
- **Line 109** (subline): keep the date but for the category portion show the translated category name when known, and just omit the trailing "· other" when the category is missing/`other` (since the main label already conveys that).

```tsx
// line 102
{tx.description?.trim()
  || (tx.category && tx.category !== 'other' ? t(tx.category) : `${t(tx.type)} ${new Date(tx.date).toLocaleDateString()}`)}

// line 109
{new Date(tx.date).toLocaleDateString()}
{tx.category && tx.category !== 'other' ? ` · ${t(tx.category)}` : ''}
```

### `src/lib/i18n.ts`
Add the two new keys (`income`, `expense`) in EN / FR / EW if not already present (they exist for tx-type filters in some places — verify and only add if missing).

## Out of scope
- Demo / partner pages (they render their own labels).
- Changing what's stored in the DB — `category: 'other'` stays as-is; this is purely a display change.
- The `t('other')` key itself remains for any other callers.

## Files touched
- `src/pages/Record.tsx`
- `src/pages/History.tsx`
- `src/lib/i18n.ts` (only if `income` / `expense` keys are missing)

