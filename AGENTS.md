# Project rules

- Learning content (programs, chapters, lessons, questions, pass mark, certificate wording) lives in the `learning_*` tables and is edited from Admin → Apprendre; never hard-code lessons in page components. Why: staff manage content without code changes.
- `learning_lessons.lesson_key` must match `lesson_progress.lesson_id`. Why: keeps existing users' lesson progress.
- The final test is graded and the certificate issued only by the `submit_final_assessment` database function. Why: users cannot grant themselves a certificate.
- Optional bottom-bar sections (Savings, Loans) are toggled per phone via `src/lib/navPrefs.ts`. Why: keeps navigation simple for low-literacy users who don't need them.
- Sign-in lockout (`login_attempts`, `pin_credentials`) is read and changed only by server functions (`login-with-pin`, plus `admin-create-user` when it creates a user or resets a PIN); the lockout functions are not callable from the app. Why: stops strangers from locking out or unlocking someone else's phone.
- Borrowers can only mark a loan payment as `reported`; only admins set it to `paid` (database trigger). Why: payment records can't be faked from the app.
- Server functions accept calls from Lovable addresses and any nuseapp.com address (`supabase/functions/_shared/cors.ts`); add any new custom domain there. Why: the app is served on app.nuseapp.com and calls from an unlisted address are blocked.
- A credit sale ("Qui me doit", `customer_debts`) is not income; each part payment (`debt_repayments`) also saves an income transaction in `sales` that day. Why: totals count only money actually received.
- Product and profile photos go in the private `user-photos` bucket under `<user_id>/...` and are shown with signed URLs (`src/lib/photos.ts`). Why: each woman's photos stay private to her.
- Selling a stock item from a sale lowers its count through the `record_stock_sale` database function with a stable sale ID (owner-only, never below 0); offline sales carry the same stock-sale data in `offlineQueue` so retries cannot deduct twice. Why: the count stays correct across offline syncing and can't change someone else's stock.
- Each stock sale is also logged in `product_sales` with the buying price at that moment; best sellers and margin read from it. Why: margin stays right after she changes a price.
- Debt repayments, savings contributions, and credit sales use `record_financial_operation` with stable operation IDs and a single offline envelope. Why: related money and stock records commit together and retries cannot duplicate them.
- Dashboard history uses `transaction_overview` with original entry counts; editable history is paginated and exports explicitly collect every page. Why: totals and score activity stay exact without downloading every raw row on ordinary screens.
- Stock screens use `inventoryApi` for typed reads and writes, preserving Pro units and thresholds separately from count-based sale products. Why: shared error handling does not erase different inventory fields.
- Record entry controls and orchestration live in focused record modules; Admin tabs live in admin modules. Why: page shells stay separate from independent workflows.
- Translation dictionaries live in domain and language modules and are merged by `i18n`. Why: existing lookup and fallback behavior stays stable while wording remains manageable.
