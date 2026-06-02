# Brand unfinished features as "Coming soon"

Goal: Across the `/showcase` demo, clearly label every feature that is mock-only, non-interactive, or not yet built — so investors see intent without thinking it's broken.

## Approach

Introduce one consistent visual language for unfinished work, then apply it everywhere a button, page, or section is non-functional.

### 1. New reusable component

`src/showcase/components/ComingSoonBadge.tsx`
- Small pill: amber/gold background, `Sparkles` or `Wrench` icon, text variants:
  - `"Coming soon"` — feature planned, not built
  - `"In development"` — partially built, evolving
  - `"Preview"` — mock data, real version will be live
- Props: `variant`, `size` (sm/md), optional `tooltip` explaining what's planned.

`src/showcase/components/ComingSoonOverlay.tsx`
- Card/section wrapper that dims content + overlays a centered badge + short message ("This module is in development — preview shown below").
- Used for full pages or large sections that are illustrative only.

### 2. Where to apply (audit pass)

**Entrepreneur app**
- Voice tab → "In development" badge in header (mock transcription).
- Photo/receipt scan entry points → "Coming soon" pill.
- Financing page → CTA buttons ("Apply", "Request") → `Preview` pills.
- Goals — auto-suggested goals → `In development`.
- Learn — locked lessons → `Coming soon`.
- Coach — quick actions that don't navigate → `Preview`.
- Transparency page → top banner "Preview module".

**Partner dashboard**
- Reports → "Download PDF" / "Schedule report" → swap toast for `Coming soon` pill on buttons.
- Pipeline → "Pre-qualify" button → `Coming soon`.
- Alerts → bulk actions → `Coming soon`.
- Support → "Schedule session", "Send message" → `Coming soon`.
- Business profile tabs:
  - Repayment schedule "Record payment" → `Coming soon`.
  - Coaching log "Add note" → `Coming soon`.
- Top bar search + filters → `Preview` tag (visual only).
- Risk → "Add to watchlist" → `Coming soon`.
- Learning Engagement → "Assign module" → `Coming soon`.
- Impact → "Export" → `Coming soon`.

**Landing / Ecosystem**
- Any nav item or CTA that doesn't route → `Coming soon`.

### 3. Global "Demo" framing

- Add a thin top strip on `/showcase/partner/*` and `/showcase/app/*`:
  > "Investor preview — data and some interactions are illustrative."
  Dismissible per session via `useShowcaseStore`.

### 4. Consistency rules

- Never remove existing content — only annotate.
- All badges use the same token (`--sc-warning` or new `--sc-soon` added to `.showcase-root` in `src/index.css`).
- Tooltip text is short and forward-looking ("Live integration ships Q3").
- No real navigation changes; clicks on `Coming soon` buttons show a `toast.info("Coming soon — this will be live in the production release")` instead of the current success toast.

## Files to add
- `src/showcase/components/ComingSoonBadge.tsx`
- `src/showcase/components/ComingSoonOverlay.tsx`
- `src/showcase/components/DemoPreviewStrip.tsx`

## Files to edit (annotation only)
- `src/index.css` — add `--sc-soon` token
- `src/showcase/ShowcaseApp.tsx` — mount `DemoPreviewStrip` in both layouts
- All entrepreneur pages listed above
- All partner pages listed above

## Out of scope
- No new real features.
- No changes to `/partner-demo` or main app code.
- No backend, no i18n.

Confirm and I'll implement.
