

The user wants Nuse Score back in the MFI Partner Portal Phase 1, but framed as a **provisional estimate** until a formal verification step ("score calculation inquiry" — reviewing docs, ROSCA proof, supplier confirmation, etc.) is completed. I need to design how that's communicated in the UI and tracked in data.

## Recommendation: "Estimated" vs "Verified" score states

Treat every Nuse Score shown to MFI staff as one of two states:

1. **Estimated** (default) — derived purely from in-app transactions. Visually flagged everywhere it appears.
2. **Verified** — MFI staff has run a "Score Inquiry" and confirmed supporting evidence (ID, ROSCA history, supplier references, business docs). Locked-in score + date + reviewer name.

This mirrors how credit bureaus distinguish "soft" vs "hard" pulls and is familiar to MFI officers.

## How it shows up in the UI

**Everywhere a score appears (client list, dashboard avg, client detail):**
- Score number is followed by a small badge: `Estimated` (amber) or `Verified` (green, with check icon)
- Tooltip on the badge: *"Estimated from app activity only. Run a Score Inquiry to verify with documentation."*

**On the Client Detail page — dedicated "Nuse Score" card:**
- Big score + tier (existing `NuseScoreCard` pattern)
- Status row: `Estimated · Based on 47 days of tracking` OR `Verified on 12 Apr 2026 by Akossiwa M.`
- If estimated → primary CTA button: **`Run Score Inquiry`**
- If verified → secondary link: `View inquiry report` + `Re-verify`

**The Score Inquiry flow (modal/drawer, Phase 1 = checklist only, no integrations):**
A simple checklist the officer ticks off + notes field + final decision:
- [ ] ID document sighted
- [ ] Business location visited / confirmed
- [ ] ROSCA membership verified with group leader
- [ ] At least 2 supplier references confirmed
- [ ] Bank/MoMo statement reviewed (if available)
- Notes textarea
- Final adjusted score (officer can accept estimate or override ±)
- `Mark as Verified` button → snapshots the score into `nuse_score_inquiries` table

**Global disclaimer banner on Dashboard (Page 2) and Reports (Page 7):**
Subtle amber strip: *"Nuse Scores shown are estimates from in-app activity. Run a Score Inquiry to verify before loan approval."* — dismissible per session.

**Loan approval guardrail:**
On the "Approve loans" action (dashboard card 3 + Loans tab), if a client's score is still `Estimated`, show a confirm dialog: *"This client's score has not been verified. Approve anyway, or run a Score Inquiry first?"* — two buttons. Doesn't block, just nudges.

## Data model addition (small, additive)

One new table, no changes to existing score logic:

```text
nuse_score_inquiries
├─ id, client_id (profiles.id), org_id (organizations.id)
├─ reviewer_id (auth.users.id), reviewed_at
├─ checklist (jsonb)  — the ticked items
├─ notes (text)
├─ estimated_score_at_review (int)  — snapshot of computed score
├─ verified_score (int)              — officer's final number
├─ status: 'verified' | 'rejected'
└─ valid_until (date, default reviewed_at + 90 days)
```

Plus a derived view/helper `current_score_status(client_id)` returning `'estimated' | 'verified' | 'expired'` (verified → expired after 90 days, prompting re-verify).

RLS: same org-scoped pattern as everything else — staff only see inquiries for clients where `profiles.mfi_id = their org_id`.

## What I'll build (added to the Phase 1 plan)

1. Migration: `nuse_score_inquiries` table + RLS + the helper function.
2. New component `<ScoreStatusBadge>` (`Estimated` / `Verified` / `Expired`) — used in client list rows, dashboard cards, client detail header.
3. Extend `NuseScoreCard` to accept a `status` prop and render the verification row + CTA.
4. New `<ScoreInquiryDialog>` — checklist + notes + score override + submit.
5. Dashboard + Reports: amber disclaimer banner.
6. Loans approve action: confirm-dialog guardrail when score is `Estimated`.
7. Phase 1 still uses the existing `computeNuseScore` engine for the estimated number — no changes there. Verified score is whatever the officer enters at inquiry time.

## Out of scope (Phase 2)

- Auto-pulling external data (bureau, MoMo statements, supplier APIs)
- Document upload + OCR for ID/business docs
- Signature capture on inquiry report
- PDF export of the inquiry report

## Files touched (delta on top of MFI portal plan)

- **New**: migration, `src/components/partner/ScoreStatusBadge.tsx`, `src/components/partner/ScoreInquiryDialog.tsx`, `src/lib/scoreInquiry.ts`
- **Edited**: `src/components/loans/NuseScoreCard.tsx`, partner Dashboard, Clients list, Client Detail, Loans tab, Reports page

