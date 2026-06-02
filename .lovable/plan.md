## Goal

Bring the Partner side of `/showcase` to the same level of depth as the existing MFI `/partner-demo` (which has 6 nav sections, ready-borrowers pipeline, NUSE Score breakdowns, cash-flow charts, alerts, tour, live preview). Keep it institution-agnostic and entirely client-side (no Supabase, no auth).

## Scope (Partner side only)

No changes to: entrepreneur portal, landing, ecosystem page, existing `/partner-demo`, real app code.

## New sidebar (10 items, grouped)

```
OVERVIEW
  • Overview                (existing, enriched)
  • Alerts & Activity       NEW — live feed of portfolio events
  • Ecosystem               (existing link)

PORTFOLIO
  • Portfolio               (existing table, enriched)
  • Pipeline                NEW — pre-qualified entrepreneurs ready for financing
  • AI Insights             (existing)

SUPPORT & GROWTH
  • Coaching & Support      (existing, enriched with scheduler stub)
  • Learning Engagement     NEW — which entrepreneurs are completing lessons
  • Impact                  (existing, enriched)

OPERATIONS
  • Risk & Performance      (existing, enriched)
  • Reports                 NEW — exportable monthly/quarterly reports (mock)
```

A grouped sidebar with section headers replaces the flat list, plus a search field and a top bar with a fake "All sectors / All regions" filter + period switcher (30d / 90d / 12mo).

## New pages

1. **Alerts & Activity** — chronological feed: payment received, lesson completed, AI insight raised, risk signal triggered, cash injection, new entrepreneur onboarded. Each row links to the right business.
2. **Pipeline** — grid of 8 "ready-for-financing" entrepreneurs not yet in portfolio: Nuse Score, days tracked, sector, region, sparkline, request amount. CTA "Pre-qualify" → toast.
3. **Learning Engagement** — table of entrepreneurs × lesson topics with progress bars, streaks, certifications earned; aggregate KPIs (lessons completed this month, active learners, avg streak).
4. **Reports** — list of mock generated reports (Monthly portfolio report, Quarterly impact report, Risk review, Coaching summary) with "Download PDF" buttons that trigger a toast ("Demo — would download a PDF in production"), plus a preview pane showing report structure.

## Enriched existing pages

- **Overview**: add period switcher, repayment-on-time bar chart per business, recent alerts strip (latest 4 from feed), "Top growers / Needs attention" tiles, "This month vs last" delta row.
- **Portfolio**: add column filters (sector / status / region), sortable headers, sticky header, and a top KPI strip; convert sparkline column to mini-chart with delta %.
- **Business Profile** (deep dive): add four tabs — *Financials* (existing chart), *Repayment schedule* (12-row amortization table + on-time chart), *Coaching log* (timeline of past coaching sessions + notes + topics), *Impact* (existing card expanded with SDG icons and per-month CO₂/waste series). Also add a "NUSE Score" card with the same 4-bar breakdown style used in `/partner-demo` (cash-flow consistency, savings rate, learning, repayment history).
- **Risk & Performance**: add risk-score distribution histogram, watchlist section with "Schedule check-in" button, and severity counts.
- **Impact**: add per-month CO₂ avoided line chart, jobs-over-time area, and SDG tiles (SDG 5, 8, 12, 13).
- **Coaching & Support**: add upcoming sessions calendar strip, recommended modules list, and a "Coach assignments" table.

## Data layer additions (`src/showcase/data/`)

- `pipeline.ts` — 8 ready-for-financing entrepreneurs with score breakdown.
- `alerts.ts` — 30 mock activity events (typed: payment / lesson / insight / risk / onboarding).
- `learningEngagement.ts` — per-business lesson progress matrix + 7 topics.
- `coachingLog.ts` — per-business past sessions + notes.
- `reports.ts` — 6 mock report metadata entries.
- `scoreBreakdown.ts` — per-business NUSE Score components.
- Extend `businesses.ts` with: `repaymentSchedule[]` (12 entries: due, paid, status), `monthlyImpact[]` (co2/waste per month), `nuseScore` total.

## New small components

- `PartnerTopBar.tsx` — period switcher + filters + search.
- `SidebarPartner.tsx` — refactored with grouped sections, section headers, search.
- `ScoreBreakdown.tsx` — reusable 4-bar score card.
- `AlertRow.tsx`, `ActivityFeed.tsx`.
- `BusinessTabs.tsx` — tabbed deep-dive container.
- `ProgressRow.tsx` — used in learning engagement and repayment.
- `ReportCard.tsx`.

## Routing additions (`ShowcaseApp.tsx`)

```
/showcase/partner/alerts
/showcase/partner/pipeline
/showcase/partner/learning
/showcase/partner/reports
/showcase/partner/portfolio/:businessId   (tabbed deep-dive)
```

## Technical notes

- All charts: existing `recharts` dependency.
- All styles: scoped `.showcase-root` tokens already in `index.css`. No new CSS variables required.
- State: read-only data + small UI state (period, filters) in component-local `useState`. No store changes.
- Deterministic mock data (no Math.random) so screenshots are stable.
- All "Download / Schedule / Pre-qualify" buttons trigger a `toast` from existing `sonner` setup, never a real action.

## Out of scope

- Mobile drawer for partner sidebar (desktop-only as today).
- Real PDF generation.
- i18n.
- Touching `/partner-demo`, entrepreneur portal, or any real app code.
