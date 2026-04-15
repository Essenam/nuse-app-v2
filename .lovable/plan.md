

# Fix: Complete i18n — No Mixed Languages

## Problem
Two issues cause English/French mixing:
1. **No reactivity**: Changing language in settings updates localStorage, but React components don't re-render. Old English labels persist until page refresh.
2. **Hardcoded English strings**: ~30+ strings across pages never use `t()`.

## Solution

### 1. Make language reactive with React context
Create a `LanguageProvider` context that wraps the app. When language changes, all components re-render with new translations.

- New file: `src/lib/LanguageContext.tsx` — React context + provider + `useLanguage` hook
- Update `App.tsx` to wrap everything in `<LanguageProvider>`
- Update `You.tsx` to call context's `changeLanguage()` instead of just `setLanguage()`

### 2. Add all missing translation keys
Add ~35 new keys to `en`, `fr`, and `ewe` in `i18n.ts`:

- **Index.tsx**: `profitTipHealthy`, `profitTipWatch`, `profitTipRecord`, `profitTipHigh`, `milestoneQualify`, `milestoneTracking`, `friend`
- **Record.tsx**: `voiceNotSupported`, `photoCaptured`, `photoComingSoon`
- **Learn.tsx**: All 6 lesson titles, descriptions, quiz questions, and answer options (these will be stored as translated objects). Also: `perfect`, `wellDone`, `correct`, `videoComingSoon`, `startQuiz`, `completed`
- **Login.tsx**: `incorrectLogin`
- **You.tsx**: `savedConfirm`
- **Index.tsx date**: Use locale-aware date formatting (`fr-FR` for French, etc.)

### 3. Update all pages to use `t()` everywhere
Replace every hardcoded English string with `t('key')` calls in:
- `Index.tsx` — profit tips, milestone message, date locale
- `Record.tsx` — toast messages, placeholder text
- `Learn.tsx` — lesson content, quiz UI strings
- `Login.tsx` — error message
- `You.tsx` — saved confirmation

### Files changed
- `src/lib/i18n.ts` — add ~35 new translation keys in all 3 languages
- `src/lib/LanguageContext.tsx` — new React context for reactive language
- `src/App.tsx` — wrap with LanguageProvider
- `src/pages/Index.tsx` — replace hardcoded strings
- `src/pages/Record.tsx` — replace hardcoded strings
- `src/pages/Learn.tsx` — translate lesson content + UI strings
- `src/pages/Login.tsx` — replace error string
- `src/pages/You.tsx` — use context for language change + replace strings

