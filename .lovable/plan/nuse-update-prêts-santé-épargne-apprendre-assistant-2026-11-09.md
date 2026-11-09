# Nuse update: Prêts, Santé & Épargne, Apprendre, Assistant

## What I found (current app)
- **Prêts** today shows the Nuse score, then a lender list once eligible. A table for "loans I already have" exists, but women cannot add one from their own app, and there are **no repayment reminders**. I will build this part instead of "keeping" it.
- **Santé** is the clinic / pharmacy directory (published places, on-duty pharmacies, error reports, admin "Santé" tab). The brief says to drop it.
- **Apprendre** already holds lessons 1–6 (money) and 7–9 (health). There are no categories yet.
- **No AI assistant exists** in the app today. Building one from scratch is new work, not reuse (see question at the end).

## 1. Prêts: one section, two big choices
- **J'ai déjà un prêt**: add, edit or close a loan (lender name as she types it, amount, monthly payment, next due date, how often). Choose a reminder (day before / same day / none). Reminders show on Home and as a phone notification when the app is open. A WhatsApp reminder would need a paid messaging service, so it is not included. Always available, no waiting period.
- **Je cherche un prêt**: shows "Inscrite le …" and "Demande possible à partir du …" (sign-up date + 90 days, worked out from her account, not typed into the code). Before day 90: steps to get ready, the calculator, related lessons, and no submit button. After day 90: a request button **only** if an admin has switched on a confirmed partner. Otherwise it says "Aucun partenaire de prêt confirmé pour le moment". There is always a note that the 90 days do not guarantee approval. No invented lenders, rates or fees are shown. The current sample lender list is hidden from women.
- Admin gets one switch, "Partenaire de prêt confirmé", plus the partner's name. Both are saved in the database, not in the code.

## 2. Santé & Épargne (replaces the directory)
- **Mes objectifs d'épargne**: several goals, each with a type (tontine, compte bancaire, réserve santé, commerce, école, autre), target amount, rhythm (daily/weekly/monthly), contributions, a progress bar and a reminder choice.
- **Mon assurance** (optional): insurer or AMU, policy number, renewal and payment dates, with reminders. It is labelled "Informations que vous avez saisies". No medical details are asked for.
- A permanent note says: "Nuse note ce que vous saisissez. Nuse ne garde pas votre argent et ne vérifie pas vos comptes."
- Remove from the women's app and from Admin: the directory, on-duty pharmacies and error reports. The stored data stays in place but is marked as retired, so nothing is lost.
- The existing savings entries (Épargne / Tontine on Record) stay as they are. Contributions to a goal can also be recorded as a savings entry so totals match.

## 3. Apprendre
- Same lessons, audio and quizzes. Add 3 category tabs: **Gérer mon argent**, **Épargner et prévoir**, **Santé et sécurité financière**. Lessons 7–9 are rewritten so they talk about planning and paying for care, not about finding clinics.

## 4. Assistant Nuse
- Not part of this update. It will be added later. Nothing is built for it now.

## 5. Language
- All new text is written separately in French (market French, simple and spoken) and English, not translated word for word. Audio buttons are on every new screen. Ewe audio is used where it already exists.

## Final check
- Before finishing I will check: an existing loan can be saved with a reminder, a request is blocked before day 90 and allowed after it only when a partner is switched on, all lessons are in Apprendre, and no clinic or pharmacy directory remains.

## Technical details
- New tables: `savings_goals`, `savings_contributions`, `insurance_records`, plus reminder fields on `self_declared_loans` (next_due_date, frequency, reminder_offset, status). RLS uses `auth.uid()` and GRANTs go to authenticated and service_role.
- New `app_settings` keys: `loan_partner_confirmed`, `loan_partner_name`, `loan_waiting_days` (default 90).
- Eligibility is `profiles.created_at + loan_waiting_days`. The same check runs on the server through an RPC before any `loan_applications` insert.
- The `/health` route becomes Santé & Épargne. The Health admin tab is removed. Health tables get COMMENT ... DEPRECATED.
- Reminders are worked out on the device from due dates (Home banner + Notification API). No server cron.
- The Learn lesson array gets a `category` field.
