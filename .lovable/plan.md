
# NUSE Showcase Demo — Investor-Ready

A self-contained, public demo that lives at `/showcase` (no auth, no NDA, no Supabase calls, no references to any specific partner). It mirrors the real NUSE platform but is generic, scalable, and tells the full ecosystem story.

The existing borrower app, admin shell, MFI partner shell, and `/partner-demo` (lender-specific NDA demo) stay untouched.

## Goal

When an investor, NGO, MFI, fund, accelerator, or government program opens the demo, they immediately see:
- A real, working Entrepreneur Portal (mobile-first)
- A real, working Partner Dashboard (desktop-first)
- A one-click view-switcher so they can experience both sides
- All in NUSE brand colors with realistic data — no lorem ipsum

## Architecture

New top-level public route, fully isolated from auth (handled like the existing `/partner-demo` branch in `App.tsx`):

```text
/showcase                          → landing + view switcher (Entrepreneur ↔ Partner)
/showcase/app                      → Entrepreneur Portal shell (mobile frame on desktop)
  ├─ /                             home dashboard (KPIs + AI messages)
  ├─ /bookkeeping                  add sale / expense / inventory / payroll / utility + history
  ├─ /voice                        voice bookkeeping (simulated mic + transcript + auto-categorize)
  ├─ /insights                     AI business insights
  ├─ /financing                    financing balance, schedule, payments, progress
  ├─ /goals                        business + savings goals
  ├─ /learn                        learning hub (7 topics + progress)
  ├─ /coach                        conversational AI business coach (scripted answers)
  └─ /transparency                 "Shared with Your Partner Organization"
/showcase/partner                  → Partner Dashboard shell (desktop)
  ├─ /                             portfolio overview KPIs + charts
  ├─ /portfolio                    portfolio table (status pills, click → profile)
  ├─ /portfolio/:businessId        business profile + 12-mo financials
  ├─ /insights                     AI portfolio insights + recommendations
  ├─ /risk                         risk & performance monitoring
  ├─ /impact                       impact dashboard
  └─ /support                      business development support / coaching recs
/showcase/ecosystem                → 5-step data-flow visualization
```

A persistent floating "Switch view" pill (top-right) lets the viewer jump between Entrepreneur and Partner at any moment. The landing page (`/showcase`) is a hero with two big entry cards + the ecosystem story.

## Mock data layer

Single source of truth in `src/showcase/data/`:
- `businesses.ts` — 5 sample businesses (Green Harvest Farms, EcoPack Solutions, Solar Sisters Energy, Fresh Foods Processing, SheBuild Construction) with: owner, location, industry, years operating, employees, financing (amount/outstanding/schedule/payment history), revenue, expenses, profit, cash flow, 12 months of monthly financials, health score, growth trend, impact metrics.
- `entrepreneur.ts` — the "logged-in" entrepreneur = Ama Mensah / EcoPack Solutions / Accra, Ghana. Today's sales, monthly summaries, transactions feed, goals, learning progress, financing.
- `transactions.ts` — ~60 realistic transactions across categories (sales, inventory, payroll, transport, utilities) over the last 90 days, deterministic so charts are stable.
- `insights.ts` — pre-written entrepreneur insights, portfolio insights, coach Q&A pairs.
- `learning.ts` — 7 topics with lessons + progress.
- All values in GHS (₵) since the entrepreneur is in Accra; partner dashboard aggregates in GHS too.

Mock data is plain TypeScript — no network, no Supabase, no localStorage required (mutations are stored in a lightweight Zustand store scoped to the showcase so adding a sale during the demo immediately reflects in dashboards).

## Entrepreneur Portal features

- **Home dashboard** — KPI cards (Today's Sales, Monthly Revenue, Expenses, Profit, Cash Flow Status, Health Score, Financing Balance, Next Payment, Growth Trend) + AI message strip with the encouraging copy from the brief.
- **Bookkeeping** — tabs Sale / Expense / Inventory / Payroll / Utility, each with Date / Amount / Category / Description. Submitting updates the in-memory store. Below: transaction history, revenue / expense / profit / cash position summaries with sparklines.
- **Voice Bookkeeping** — big mic button → simulated 2-second "listening" → renders one of two scripted transcripts ("I sold 500 cedis of packaging products today" / "I spent 120 cedis on transportation"), shows speech-to-text bubble, auto-detected category pill, and a "Confirm & record" CTA. Positioned as a flagship Nuse capability.
- **Business Insights** — AI cards with the example insights, each with a chart (recharts: line, bar, area).
- **Financing** — original amount, current balance, repayment progress bar, schedule table, payment history, "Next payment due in 7 days", "90% repayment compliance".
- **Goals & Savings** — set/track goals (hire employee, buy equipment, second location, +20% revenue) with progress rings.
- **Learning Hub** — 7 topic cards with progress %, click → lesson detail.
- **AI Business Coach** — chat UI with scripted Q&A for the 5 example questions, fully client-side (no LLM call required for the demo).
- **Transparency Center** — list of exactly what's shared with the partner + the transparency statement.

## Partner Dashboard features

- **Portfolio overview** — KPI cards (Total Businesses, Portfolio Value, Outstanding, Avg Revenue Growth, Repayment Rate, Needs Attention, Jobs Supported, Women Employed) + charts (portfolio growth, repayment rate, sector breakdown).
- **Portfolio table** — all 5 businesses with sector, financing, revenue trend sparkline, repayment status, health score, last activity, green/yellow/red status. Row click → profile page.
- **Business profile** — owner, industry, years, employees, financing, location + 12-month revenue/expenses/profit/cash flow charts.
- **AI portfolio insights** — generated cards with the example portfolio insights + suggested actions.
- **Risk & Performance** — outstanding balances, repayment history, upcoming payments, risk indicators, health scores, activity heatmap.
- **Impact dashboard** — jobs created, women employed, revenue growth, businesses expanded, communities served, environmental metrics, success rate, with bar/donut charts.
- **Business Development Support** — coaching recommendations linked to specific businesses (bookkeeping training, inventory optimization, pricing review, growth planning, expansion financing).

## Ecosystem page

`/showcase/ecosystem` — a 5-step horizontal flow (entrepreneur → Nuse → entrepreneur outputs → partner outputs → opportunities) with icons, copy, and connecting lines. Acts as the "story" page investors land on from the home.

## Generic language enforcement

Throughout the showcase: "Partner Dashboard", "Partner Organization", "your partner", "supporting organizations". No mention of We-Power, CEO Africa, WOCEN, or any specific institution. Sector list is broad (microfinance, community bank, women's program, NGO, cooperative, impact investor, accelerator, dev org) and appears only on the landing page as "Built for".

## Design

- Brand tokens applied locally to the showcase via a CSS scope (`.showcase-root`) so it does not disturb the existing app:
  - Primary green `#09423A`, gold accent `#C9B271`, ivory background `#F4F3EE`.
  - Added as HSL semantic tokens in `index.css` under the scope, plus matching Tailwind aliases.
- Entrepreneur Portal rendered inside a phone-frame mock when viewed on desktop ≥1024px, full-screen on mobile.
- Partner Dashboard uses a left sidebar (collapsible) + top bar with the view-switcher.
- Charts: recharts (already in stack). Icons: lucide-react. No new heavy deps.

## File plan

New files only (no edits to existing pages/routes besides the App.tsx routing branch):

```text
src/App.tsx                                              [edit: add /showcase branch like /partner-demo]
src/showcase/
  ShowcaseApp.tsx                                        router + view-switcher provider
  components/
    ViewSwitcher.tsx
    PhoneFrame.tsx
    KpiCard.tsx
    InsightCard.tsx
    StatusPill.tsx
    SidebarPartner.tsx
    BottomNavEntrepreneur.tsx
    AiMessageStrip.tsx
  data/
    businesses.ts
    entrepreneur.ts
    transactions.ts
    insights.ts
    learning.ts
    coach.ts
  store/
    useShowcaseStore.ts                                  Zustand store (transactions, goals, progress)
  pages/
    Landing.tsx
    Ecosystem.tsx
    entrepreneur/
      Home.tsx
      Bookkeeping.tsx
      Voice.tsx
      Insights.tsx
      Financing.tsx
      Goals.tsx
      Learn.tsx
      Coach.tsx
      Transparency.tsx
    partner/
      Overview.tsx
      Portfolio.tsx
      BusinessProfile.tsx
      Insights.tsx
      Risk.tsx
      Impact.tsx
      Support.tsx
src/index.css                                            [edit: add .showcase-root token scope]
```

## Out of scope (intentionally)

- No Supabase tables, no edge functions, no auth.
- No changes to the existing borrower app, admin, MFI partner shell, or `/partner-demo` NDA demo.
- No real LLM calls — coach + insights are scripted for deterministic demos.
- No i18n inside the showcase (English only; the production app keeps its EN/FR).
- No PDF export in v1 (can be added later if needed).

## Technical notes (for non-technical reader, skip if you like)

- The showcase is wired exactly like the existing `/partner-demo` branch: a `currentPath.startsWith('/showcase')` check in `App.tsx` short-circuits auth and renders `ShowcaseApp`.
- All mock data is deterministic — same numbers every load — so screenshots and screen-share demos are reproducible.
- A small Zustand store lets adding a sale or marking a lesson complete during the live demo persist for the session only.
