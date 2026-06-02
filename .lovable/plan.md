## Goal

Reduce the partner showcase from 10 sub-pages to **5 focused pages**, removing redundancy with Overview.

## Final navigation (5 pages)

1. **Overview** — KPIs, revenue chart, sector mix, top movers, embedded Portfolio Insights + latest Alerts (already present).
2. **Portfolio** — list of supported businesses, with a **Pipeline tab** at the top for prospects/applications. Business profile detail page stays at `/portfolio/:businessId`.
3. **Risk & Alerts** — merges current Risk & Performance + Alerts & Activity into one page with two sections: live alerts feed on top, risk/compliance table below.
4. **Impact & Learning** — merges Impact + Learning Engagement + Coaching & Support into one growth-and-outcomes page (impact KPIs, learning engagement chart, coaching log).
5. **Reports** — unchanged.

## Removed / merged

- `Insights` page → folded into Overview (already shown there).
- `Pipeline` page → becomes a tab inside Portfolio.
- `Alerts` page → merged into new "Risk & Alerts".
- `Support` and `Learning` pages → merged into new "Impact & Learning".

## Technical changes

- **Routes** in `src/showcase/ShowcaseApp.tsx`:
  - Remove: `insights`, `pipeline`, `alerts`, `support`, `learning`, `impact`, `risk`.
  - Add: `risk-alerts` (new combined page), `growth` (new combined Impact & Learning page).
  - Keep redirects from old paths to the new homes so existing links don't break.
- **Sidebar** (`SidebarPartner.tsx`) and **mobile nav** (`PartnerMobileNav.tsx`): replace the 4-group structure with one flat group of 5 items + Ecosystem link kept separate.
- **New page**: `src/showcase/pages/partner/RiskAlerts.tsx` — composes the existing `ActivityFeed` rows + the risk table currently in `Risk.tsx`.
- **New page**: `src/showcase/pages/partner/Growth.tsx` — composes impact KPIs (from `Impact.tsx`), learning engagement chart (from `LearningEngagement.tsx`), and coaching log (from `Support.tsx`).
- **Portfolio update**: `Portfolio.tsx` gains a simple top tab switcher (`Portfolio | Pipeline`) rendering the existing portfolio table or the pipeline list from `Pipeline.tsx`.
- **Delete** the now-unused page files: `Insights.tsx`, `Pipeline.tsx`, `Alerts.tsx`, `Support.tsx`, `LearningEngagement.tsx`, `Impact.tsx`, `Risk.tsx` (after their content is moved into the new composed pages).
- Overview's "See all" link on the alerts strip retargets to `/showcase/partner/risk-alerts`.

## Out of scope

- No changes to entrepreneur portal, data files, or branding components.
- No visual redesign — reuse existing cards, tokens, and components.
