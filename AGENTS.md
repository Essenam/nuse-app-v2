# Project rules

- Learning content (programs, chapters, lessons, questions, pass mark, certificate wording) lives in the `learning_*` tables and is edited from Admin → Apprendre; never hard-code lessons in page components. Why: staff manage content without code changes.
- `learning_lessons.lesson_key` must match `lesson_progress.lesson_id`. Why: keeps existing users' lesson progress.
- The final test is graded and the certificate issued only by the `submit_final_assessment` database function. Why: users cannot grant themselves a certificate.
- Optional bottom-bar sections (Savings, Loans) are toggled per phone via `src/lib/navPrefs.ts`. Why: keeps navigation simple for low-literacy users who don't need them.
