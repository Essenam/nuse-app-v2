

## Demo refinements — bilingual (EN/FR), no hardcoding

Updating the previously approved demo plan: instead of hardcoding French strings, the partner demo will be **fully bilingual** with a language toggle, using the existing i18n infrastructure.

### Language handling

- Reuse the existing `LanguageProvider` / `useLanguage` (`src/lib/LanguageContext.tsx`) and `src/lib/i18n.ts` translation system.
- Add a new namespace `partnerDemo` in `src/lib/i18n.ts` with all demo strings keyed in both `en` and `fr` (drop `ewe` for the demo — MFI sales is EN/FR only).
- Top-right of the demo banner: a small **EN / FR** toggle pill. Default = FR (since the primary audience is Togo MFIs), but EN is one click away for international funders.
- All copy in demo screens (KPIs, tour steps, NDA, PDF report, "ready borrowers" card, timeline graphic) reads from `t('partnerDemo.xxx')` — zero hardcoded strings.
- Numbers stay in CFA regardless of language.

### Everything else stays as previously approved

- NDA gate (bilingual copy now), `?for=` query param for personalization.
- Real PDF export via `jspdf` + `jspdf-autotable`, generated in the currently selected language.
- Reframed loan pillar: "Before NUSE: 1–3 months of manual bookkeeping" timeline + "Ready borrowers near you" pipeline card.
- Drop the misleading "23 of your clients are loan-eligible" copy.
- Lovable badge: hidden via the publish settings toggle (one-click, no code change).

### Files (delta)

- **Edit**: `src/lib/i18n.ts` — add `partnerDemo` namespace with EN + FR keys for every string used in the demo.
- **New (within still-to-be-built demo)**: `src/components/partner/PartnerDemoLanguageToggle.tsx` — small EN/FR pill wired to `useLanguage`.
- All `src/pages/partner-demo/*.tsx`, `DemoTour.tsx`, `PartnerDemoNdaGate.tsx`, and `partnerDemoPdf.ts` → consume `t()` instead of hardcoded strings.
- `partnerDemoData.ts` — keep names/business types neutral (real-sounding names work in both languages); any labels (e.g. business type "Commerce") moved to translation keys.

### Out of scope
- No `ewe` translation for demo screens.
- No persistent language preference for the demo (uses the app's existing `LanguageContext`, which already persists).

