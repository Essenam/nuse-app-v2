
## Goal
Add a "Live preview" page to the MFI partner demo showing a read-only mock of the actual partner workspace populated with the existing demo data — without duplicating components or data already in the codebase.

## Anti-redundancy approach

Instead of rebuilding Dashboard / Clients / Loans / ClientDetail markup inside a new file, **reuse the real partner pages directly** by rendering them inside a wrapper that injects the demo dataset.

The real pages (`PartnerDashboard`, `PartnerClients`, `PartnerLoans`, `PartnerClientDetail`) already exist. We mount them as-is inside a device-frame wrapper, and provide the demo data via a thin context override — no copy-pasted JSX, no parallel KPI tiles, no duplicated tables.

## What gets built

### 1. New page: `src/pages/partner-demo/DemoLivePreview.tsx`
- Renders a device frame (rounded border + chrome bar showing `your-mfi.nuse.app`).
- Inside the frame: a small in-page tab strip (Dashboard / Clients / Loans) that swaps which real partner page is mounted.
- Wraps the mounted page in a `<DemoDataProvider>` that supplies `demoClients`, `demoStats`, etc. from the existing `src/lib/partnerDemoData.ts`.
- Read-only: intercepts navigation/mutations at the provider level (any `onClick` that would navigate just opens the existing client-detail Sheet with demo data).

### 2. Data injection (no duplication)
- Add a tiny `PartnerDataContext` (new file `src/lib/partnerDataContext.tsx`) with a default that calls the real Supabase hooks, and a demo override that returns `partnerDemoData`.
- Refactor the 4 real partner pages to read their data from this context instead of calling Supabase directly inline. **This is the only change to existing partner pages** — same JSX, same styling, just data source swapped.
- Result: the real `/partner/*` pages keep working unchanged for MFI staff; the demo mounts the same components with demo data.

### 3. Nav + route
- `PartnerDemoLayout.tsx`: add one nav entry "Live preview" (icon `Eye`), bump mobile bottom nav from `grid-cols-5` → `grid-cols-6`.
- `App.tsx`: add `<Route path="live-preview" element={<DemoLivePreview />} />` inside the existing `/partner-demo` route block.

### 4. i18n (only new strings, no duplicates of existing ones)
Add to `src/lib/i18n.ts`:
- `pd_nav_live_preview` — "Live preview" / "Aperçu en direct"
- `pd_lp_intro` — "This is your team's workspace, populated with the demo clients above." / FR equivalent
- `pd_lp_frame_url` — "your-mfi.nuse.app"
- `pd_lp_readonly_badge` — "Read-only preview" / "Aperçu lecture seule"

All KPI / table / status labels reuse existing `pd_*` and partner-page keys.

## Files touched
- **new** `src/pages/partner-demo/DemoLivePreview.tsx` (~80 lines: frame + tab switcher + provider wrapper)
- **new** `src/lib/partnerDataContext.tsx` (~40 lines: context + default Supabase-backed hook + demo override)
- **edit** `src/pages/partner/PartnerDashboard.tsx`, `PartnerClients.tsx`, `PartnerLoans.tsx`, `PartnerClientDetail.tsx` — replace inline data fetching with `usePartnerData()` from the new context (no UI changes)
- **edit** `src/components/partner/PartnerDemoLayout.tsx` — one nav item, grid-cols bump
- **edit** `src/App.tsx` — one route line
- **edit** `src/lib/i18n.ts` — 4 new keys × 2 languages

## What we explicitly do NOT do
- No new KPI tile components, no new tables, no new client-detail layout — all reused.
- No copy of `generateCashflow` rendering — the existing client detail page already renders it.
- No replication of Alerts / Payments / Reports / Settings (only the 4 highest-impact screens).
- No new device-frame component library — plain Tailwind div with rounded border + URL bar.

## Risks
- Refactoring 4 real partner pages to use a context is a touch invasive; mitigated by keeping the default context implementation identical to today's inline fetching, so behavior for real MFI staff is byte-for-byte the same.
