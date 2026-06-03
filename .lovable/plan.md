## Goal

Make the entrepreneur Business Insights page genuinely useful for a woman running a small business in West Africa — at a glance she should see *what's growing, what's draining, and what to do next*.

## What's there today

- A single 12-month revenue vs expenses **bar chart**
- A list of 5 static insight cards (`ENTREPRENEUR_INSIGHTS`)
- No filters, no breakdowns, no comparisons

## New page structure (top → bottom)

1. **Header + date filter**
   - Title, subtitle, and a segmented filter: `1M · 3M · 6M · 12M · YTD` (default 3M)
   - Filter drives every chart and KPI below

2. **KPI strip (4 small cards)**
   - Revenue (period total + % vs previous period, up/down arrow)
   - Expenses (same)
   - Profit (same)
   - Profit margin %
   - Each card shows a tiny sparkline

3. **Revenue & expenses trend — line chart** (replaces bar chart)
   - Two lines: revenue (gold) and expenses (terracotta)
   - Optional shaded "profit" area between them
   - Smooth, dots on hover, tooltip in CFA

4. **What's driving sales** — sales category breakdown
   - Horizontal bar chart or donut: e.g. Wholesale, Retail, Custom orders, Online
   - Each row shows amount + % of total + delta vs previous period
   - Helps her see which channel grew or shrank

5. **Where money is going** — expense category breakdown
   - Same layout for: Inventory, Transportation, Salaries, Rent, Utilities, Marketing, Other
   - Highlights the biggest category and the fastest-growing one (the "watch this" row)

6. **Best & worst day/week** mini insight
   - "Your best sales day this period was Friday (avg 14,500 CFA)"
   - "Tuesdays are your slowest — try a promo"

7. **Plain-language insight cards** (existing `ENTREPRENEUR_INSIGHTS`)
   - Keep as the "AI summary" closing section, lightly restyled to feel like takeaways

## Brainstorm — what entrepreneurs actually want

Included above; flagged here so we can drop any she doesn't need:

- Cash on hand trend / runway in weeks
- Top customers (who pays the most, who pays late)
- Top products (best margin vs best seller)
- Day-of-week / hour-of-day sales heatmap
- Upcoming bills / loan payment vs expected cash
- Seasonality hint ("Sales usually peak in December")
- Compare me vs other businesses in my sector (anonymized benchmark)
- Goal tracker ("You're 72% of the way to your 500k CFA month")

Recommend shipping items 1–7 in the main layout now, and keeping cash-runway, top customers, top products, and the sector benchmark as a follow-up if she likes the direction.

## Technical notes

- File: `src/showcase/pages/entrepreneur/Insights.tsx`
- Extend `src/showcase/data/businesses.ts` (or add `src/showcase/data/insightsBreakdown.ts`) with mock `salesByCategory` and `expensesByCategory` arrays per business, plus a `daily` series so the date filter has something to slice. Keep numbers realistic for a Ghana SME in CFA.
- Use existing Recharts (`LineChart`, `Area`, `BarChart` horizontal, `Tooltip`). No new deps.
- Reuse `--sc-gold`, `--sc-terracotta`, `--sc-ivory`, `--sc-muted` tokens — no hardcoded colors beyond those already used in the showcase.
- Date filter = local `useState` deriving a sliced dataset with `useMemo`; no routing changes.
- Keep mobile-first (page is rendered inside the entrepreneur phone frame): KPI strip becomes 2x2 on narrow widths, category bars stack full-width.

## Open questions before building

- Keep the existing 5 AI insight cards at the bottom, or rewrite them to reflect the new period filter?
- Want the sector benchmark / "vs other businesses" card in v1, or save for later?
- Currency: keep CFA across the board (matches memory) — confirm.
