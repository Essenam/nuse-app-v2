
The user wants documentation, not code changes. I have enough context across pages, auth, edge functions, schema, and roles to write a complete platform overview. I'll output it as a downloadable Markdown document so they can use it directly. This is a non-build artifact task — I'll generate the doc in `/mnt/documents/` once approved.

## Plan

**Goal**: Produce a complete written overview of the Nuse platform — purpose, users, roles, features, data model, integrations, offline behavior, languages, and admin tooling — formatted for documentation use.

**Deliverable**: A single Markdown file `nuse-platform-overview.md` in `/mnt/documents/`, downloadable as an artifact. Contents will cover:

1. **Product summary** — What Nuse is, who it's for (women entrepreneurs in West Africa), CFA currency, light-mode warm palette, PWA installable on iOS/Android with custom splash screens.

2. **User roles** — Three roles backed by the `user_roles` table + `has_role` / `is_super_admin` security-definer functions:
   - **Borrower (default user)** — phone + 4-digit PIN auth (phone → `<digits>@nuse.local`, PIN → `nuse_<pin>` password). Sees the borrower shell with bottom nav.
   - **Admin** — created by super admin; manages users, categories, voice data, settings.
   - **Super admin** — additionally can delete categories/roles/settings.

3. **Authentication flow** — Login vs Signup, separate `/admin/login` route, forgot-PIN flow via WhatsApp to admin, `must_change_pin` flag forces PIN change after admin reset.

4. **Borrower features** (per page):
   - **Home (`/`)** — greeting, streak chip, today's income/expense/profit/days-tracked stat cards, weekly bar chart, profit health %, 90-day loan-ready milestone, recent transactions, welcome-back dialog.
   - **Record (`/record`)** — 3 input methods: Manual (custom CFA keypad), Voice (MediaRecorder → ElevenLabs Scribe v2 with biased keywords + editable transcript), Photo (Lovable AI Gemini receipt scan). Category grid with custom-add.
   - **History (`/history`)** — list, edit, delete, pending-sync indicator for offline queue.
   - **Learn (`/learn`)** — 6 financial-literacy lessons with FR/EW/EN video tracks, 3-question quiz each, confetti on perfect score, progress bar.
   - **You (`/you`)** — profile (name + language), achievements card with 11 badges, "Help improve Ewe" opt-in toggle, CSV export, logout.
   - **Onboarding** — 2-step (business types multi-select, work location single-select).

5. **Gamification** — streaks (current + best), 11 badges (first_entry, streak_3/7/30, cfa_100k, cfa_1m, all_lessons, loan_ready 90 days, etc.), welcome-back dialog throttled to once per day.

6. **Languages** — English, French, Eʋegbe (Ewe). i18n via `t()` helper, language stored on profile.

7. **Offline-first** — IndexedDB queue (`idb-keyval`) for insert/update/delete, React Query persisted to localStorage for 7 days, OfflineBanner, auto-retry on reconnect.

8. **AI integrations**:
   - `transcribe-voice` edge function → ElevenLabs Scribe v2 (Ewe `ewe`, French `fra`, English `eng`) with `biased_keywords` for category names.
   - `scan-receipt` edge function → Lovable AI Gateway (Gemini) for OCR + amount/category suggestion.
   - `tts-elevenlabs` edge function → used by Remotion video pipeline for lesson narration.

9. **Admin features** (per tab):
   - **Users** — create user (auto 4-digit PIN), reset PIN, send PIN via WhatsApp.
   - **Categories** — manage business_type / income / expense / work_location custom categories.
   - **Stats** — total users/transactions, income/expense totals, category breakdown.
   - **Content** — lesson completion stats and average quiz scores.
   - **Voice** — browse/filter `voice_corrections`, audio playback via signed URLs, manual sample creation (record or upload), ZIP/CSV dataset export for fine-tuning.
   - **Settings** — admin WhatsApp number for forgot-PIN routing.

10. **Database schema** — table-by-table summary of `profiles`, `transactions`, `lesson_progress`, `custom_categories`, `user_roles`, `voice_corrections`, `app_settings`, plus RLS posture (own-rows for users, admin-read-all, super-admin delete) and storage bucket `voice-corrections` (private).

11. **Tech stack** — React 18 + Vite + TS + Tailwind, shadcn/ui, React Query w/ persistence, Recharts, Remotion (video lesson rendering pipeline lives in `/remotion`), Supabase via Lovable Cloud, ElevenLabs, Lovable AI Gateway.

12. **PWA** — manifest, custom icons (purple N + peach), iOS splash screens for 14 device sizes, standalone display, works offline.

**Steps**:
1. Switch to default mode.
2. Write the Markdown content with `code--exec` heredoc to `/mnt/documents/nuse-platform-overview.md`.
3. Emit `<lov-artifact>` so the user can download it.
4. No code in the app changes.

**Optional follow-up offer**: also produce a PDF version if user wants something more shareable.
