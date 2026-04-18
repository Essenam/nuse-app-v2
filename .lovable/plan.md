
The user is right — the Loans tab currently shows a locked screen for 90 days, which is dead weight. We need to make it valuable BEFORE eligibility, not just a "come back later" message.

## What to show pre-90 days

Turn the Loans tab into a **"Loan Readiness Hub"** — useful from day 1, exciting to visit, and builds anticipation for unlock day.

### New pre-90 layout (replaces current EligibilityProgress)

1. **Hero progress card** — bigger, more visual
   - Large circular progress ring (not just a bar) showing days tracked / 90
   - Countdown: "X days until you unlock loans"
   - Preview of their *current* Nuse Score (even if not eligible yet) so they see it grow
   - Tier badge with "Building" status

2. **"What you'll unlock" preview** — make it tangible
   - Show the 4 lenders as **blurred/locked cards** with logos, rates, and amount ranges visible
   - "Unlock in X days" overlay on each
   - Creates desire + transparency about what's coming

3. **Loan Calculator (available now!)** — already built, just surface it prominently
   - Big CTA card: "Plan ahead — try the calculator"
   - They can model loans before they're eligible

4. **Learn about loans** — mini education cards
   - "How loans work" / "What's a good interest rate?" / "How to prepare" 
   - Links into existing Learn tab lessons (or shows inline tips)

5. **Daily action card** — drives engagement
   - "Track today to move closer to unlock" → button to /record
   - Shows streak if they have one

### Post-90 (eligible) — minor polish
- Keep current layout but add a celebratory "Unlocked!" banner the first time
- Already looks good; small visual upgrades only

## Files

**Edit**
- `src/components/loans/EligibilityProgress.tsx` — full redesign into the hub layout above
- `src/pages/Loans.tsx` — pass `score` (not just `daysTracked`) to EligibilityProgress so we can show preview score
- `src/lib/i18n.ts` — new strings: `daysUntilUnlock`, `previewScore`, `whatYouUnlock`, `unlockInDays`, `planAhead`, `tryCalculator`, `trackTodayCta`, `loanReadinessHub`, etc. (EN/FR/EWE)

**New**
- `src/components/loans/LockedLenderPreview.tsx` — blurred lender card with unlock overlay
- `src/components/loans/CircularProgress.tsx` — SVG ring component for the hero

No DB changes. No new routes. Pure UI.

## Visual approach
- Warm earthy palette (per memory) — gold ring on cream, terracotta accents
- Locked cards: `blur-sm` on content + lock icon overlay + `Unlock in Xd` chip
- Subtle `animate-fade-in` on cards as they appear
- Mobile-first (473px viewport confirmed)
