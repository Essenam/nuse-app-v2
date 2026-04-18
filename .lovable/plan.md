
This is a massive 3-4 week build. The user pasted two specs: (1) a full Loans marketplace, and (2) the start of a Nuse Score assessment system (truncated mid-sentence). I need to break this into phases — trying to build it all in one shot will produce a brittle, untested mess. I also need to flag the truncated Nuse Score spec and clarify scope before committing.

Key considerations:
- App memory says "Loans are a bonus at 90 days, not the main purpose" — so Loans tab fits, but should not dominate.
- No real lender API partners exist yet → submission will be a stored record + admin notification, not a real webhook integration. I should call this out.
- Nuse Score replaces "credit score" — user explicitly said this. The score is the gate to loan amounts and lender matching, so it must come **before** the marketplace UI is meaningful.
- Spec mentions push notifications + SMS — neither is set up. Push needs a service worker + VAPID; SMS needs Twilio. Out of MVP.
- Dark mode requested in spec but project memory says light-mode only. I'll honor memory.

## Proposed phased plan

### Phase 1 — Foundations (this build)
1. **Database schema**: `lenders`, `loan_applications`, `loan_payments`, `loan_deferments`, `nuse_scores` (cached score + breakdown JSON). RLS: users see own; admins see all; super-admin can delete. Seed 4 lenders (FINCA, Kiva, Local Bank, Tigo) as editable rows.
2. **Nuse Score engine** (`src/lib/nuseScore.ts`): pure function over user's transactions + profile → `{ score 0-850, tier, breakdown, daysTracked, avgIncome, avgExpense, avgProfit, recommendedRange }`. Components from transaction data only for v1: consistency of tracking, profit margin, income stability, expense discipline, days tracked, transaction volume. Assessment-questionnaire components (references, documents, persona) deferred to Phase 4.
3. **Loans tab**: 5th tab in `BottomNav` (between Learn and You), gated by 90-day rule. Under 90 days → progress screen. 90+ → score card + lender list + "My applications" section.
4. **Loan calculator**: standalone modal/page reachable from Loans tab and Learn tab — slider + term + lender → monthly payment + affordability vs user income.

### Phase 2 — Application flow (next build)
4-step wizard (amount → affordability → purpose → consent), draft autosave to localStorage, submission writes to `loan_applications` with status `pending`, optional admin email/WhatsApp ping via existing pattern.

### Phase 3 — Application tracking + active loan management
My Applications view, status detail, admin status-update UI (since no real lender webhook), accept/decline, payment schedule generation, "I've paid" self-report, deferment requests.

### Phase 4 — Nuse Score full assessment
Persona questionnaire, references, document uploads, scoring across 8 components per the (truncated) spec, lender export.

### Phase 5 — Notifications & integrations
Real push (service worker + VAPID), SMS via Twilio, lender webhook endpoint, analytics dashboard for admin.

## Files for Phase 1

**New**
- `supabase/migrations/<ts>_loans_and_score.sql` — 5 tables, RLS, lender seed data
- `src/lib/nuseScore.ts` — score computation
- `src/lib/loans.ts` — amortization formula, affordability tiering, types
- `src/pages/Loans.tsx` — eligibility gate + score card + lender list + applications stub
- `src/pages/LoanCalculator.tsx` — standalone calculator
- `src/components/loans/NuseScoreCard.tsx`
- `src/components/loans/LenderCard.tsx`
- `src/components/loans/EligibilityProgress.tsx`

**Edited**
- `src/components/BottomNav.tsx` — add Loans tab (Wallet icon) at position 3
- `src/App.tsx` — routes `/loans`, `/loans/calculator`
- `src/lib/i18n.ts` — Loans/score/calculator strings (EN/FR/EW)

## Things I will NOT do without confirmation
- Real lender API integration (no partner agreements yet — submissions stay internal)
- Push notifications + SMS infra (Phase 5)
- Dark mode (memory says light-only)
- Phase 4 questionnaire-based score (the pasted spec was truncated mid-sentence)

## Questions before I start

1. **Score gating**: Does the 90-day rule check (a) calendar days since first transaction, or (b) days with at least one transaction? Different users will track differently — (b) is fairer but slower to unlock.
2. **Lender data**: For MVP should the 4 lenders (FINCA, Kiva, Local Bank, Tigo) be seeded as real editable DB rows admins can manage from Admin tab, or hardcoded in TS for now?
3. **Truncated Nuse Score spec**: Your message cut off after the scoring scale. Should I (a) proceed with a transaction-derived score for Phase 1 and tackle the full 8-component assessment in Phase 4 once you paste the rest, or (b) wait until you paste the complete spec before any score code lands?
4. **Phase 1 scope confirmation**: Build only Phase 1 (DB + score engine + Loans tab + calculator + lender list, no application flow yet)? Or push application submission into Phase 1 too?
