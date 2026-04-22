
## Goal
Simplify the Record page so there's **one unified entry form** for every input method (manual / voice / photo / item-tap), drop the "TODAY" wording, and remove the "My Cash" vs "Items" tab split.

## Resulting UX

```text
┌─────────────────────────────┐
│        Record               │
│                             │
│  📅 Today  (tap to change)  │   ← inline date chip, defaults to today
│                             │
│  💰 My sales       12 000 ▸ │   ← tap → unified EntrySheet (income)
│  💸 My expenses     4 500 ▸ │   ← tap → unified EntrySheet (expense)
│                             │
│  Quick items                │   ← horizontal grid of article icons
│  🍞 🥤 🌽 🧴 ➕               │   ← tap → unified EntrySheet pre-filled
│                             │
│  Today's entries            │
│  🍞 Bread          1 500 CFA│
│  🥤 Drinks         2 000 CFA│
└─────────────────────────────┘
```

Inside the EntrySheet (one component, all methods):
- Top: method switcher (Manual / Voice / Photo) — same 3-tab strip moved INTO the sheet
- Category grid (always visible for both income & expense)
- Method-specific input area (keypad / mic / camera) — already exists
- Save button

When the user taps a quick-item tile, the same EntrySheet opens with `txType=income`, the matching category pre-selected, method defaulted to `manual`, keypad ready.

## Changes to `src/pages/Record.tsx`

1. **Remove the outer "Input methods" Tabs** (lines 800–816). Move that 3-tab strip into `EntrySheet` as the first element above the category grid. EntrySheet gets local `method` state instead of receiving it as a prop.
2. **Remove the "Ma Caisse / Articles" Tabs wrapper** (lines 819–896). Render a single flat layout:
   - Date chip at top (replaces the bottom "Add for another date" link)
   - Two `SummaryCard`s (sales / expenses)
   - "Quick items" article grid (was Articles tab content)
   - "Today's entries" list — show **all** today's transactions (income + expense), not just income
3. **Quick-item tap behavior**: instead of opening `ArticleAmountSheet` (keypad-only), open the unified `EntrySheet` with `txType='income'` + a new `prefillCategory` prop that seeds `category` state. Delete `ArticleAmountSheet` (no longer needed → less code).
4. **Date control**: replace the bottom collapsible date row with a top inline pill button `"📅 {formatted date}"` that toggles a native `<input type="date">`. Default stays `today`. Value flows into EntrySheet as before.
5. **Drop `view` state** (`maCaisse`/`articles`) entirely.

## i18n changes (`src/lib/i18n.ts`)

Update labels in EN / FR / EW:
- `mesVentes`: `"My sales today"` → `"My sales"` ; `"Mes ventes d'aujourd'hui"` → `"Mes ventes"` ; `"Nye nudzraƒe egbe"` → `"Nye nudzraƒe"`
- `mesDepenses`: `"My expenses today"` → `"My expenses"` ; `"Mes dépenses d'aujourd'hui"` → `"Mes dépenses"` ; `"Nye gazazã egbe"` → `"Nye gazazã"`
- Add `quickItems` key: `"Quick items"` / `"Articles rapides"` / `"Nu kpata"`
- Add `todaysEntries` key: `"Today's entries"` / `"Entrées d'aujourd'hui"` / `"Egbe ƒe nuŋlɔɖiwo"`
- Keep `maCaisse` / `articles` / `addForOtherDate` keys in the file (still referenced elsewhere, e.g. BottomNav/Demo) but no longer used here.

## Files touched
- **edit** `src/pages/Record.tsx` — restructure as above; remove `ArticleAmountSheet`; `EntrySheet` owns method state
- **edit** `src/lib/i18n.ts` — copy updates + 2 new keys × 3 languages

## Out of scope
- Changing how transactions are saved (same `saveTransaction` payload)
- Touching History / Demo pages that also use `maCaisse`/`articles` keys
- Enabling voice / photo (still gated `bientôt`)
