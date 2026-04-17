
## Fix: duplicate "+" on Record Transaction button

The button in `src/pages/Index.tsx` renders both a `<Plus>` icon AND a translation string that starts with `"+ "`. That's why two pluses show up in all three languages.

### Change
In `src/lib/i18n.ts`, remove the leading `"+ "` from the `recordTransaction` value in all three locales:
- EN: `'+ Record Transaction'` → `'Record Transaction'`
- FR: `'+ Enregistrer'` → `'Enregistrer'`
- EW: `'+ Ŋlɔ ga'` → `'Ŋlɔ ga'`

The `<Plus>` icon already in `Index.tsx` stays — single, clean plus on the left.

### Files touched
- `src/lib/i18n.ts` (3 small string edits)

No other usages of `recordTransaction` need changes.
