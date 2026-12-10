# Code review and staged repair plan

No application source has been changed. Baseline: all 33 existing tests pass; `bun run lint` fails with 285 errors and 30 warnings.

## Confirmed findings

### High — Failed edits and deletes can look successful
`updateTransaction` and `deleteTransaction` queue every caught failure, including permanent server rejections (`src/lib/api.ts:100-139`). History closes the editor or shows “Deleted” without knowing whether the server accepted the change (`src/pages/History.tsx:35-60`). The sync queue can later drop a rejected operation.

**Cost:** a woman can believe an entry was corrected or removed, then see the old value return or have the change silently lost.

### High — Multi-step financial writes can be left half-saved
Debt repayment writes `debt_repayments` and then a separate income transaction (`src/lib/debtsApi.ts:59-70`). Savings contribution writes a transaction, contribution, and reminder update separately (`src/lib/planningApi.ts:50-60`). Credit sale writes debt before stock (`src/pages/Record.tsx:431-441`). These operations do not share one transaction or one retry-safe envelope.

**Cost:** a failure or retry can make debt, income, savings, and stock disagree; a retry after a partial debt repayment can count money twice.

### Medium — Transaction history is loaded without bounds
`getTransactions` retrieves every transaction and is reused across Record, History, Home, Settings, Loans, and Pro screens (`src/lib/api.ts:45-53`). History renders the whole array. Admin separately downloads every profile and every transaction and repeatedly filters them per user (`src/lib/api.ts:163-180`, `src/pages/Admin.tsx`). Partner client detail also downloads a client's full history.

**Cost:** screens and exports become slower and consume more memory on low-end phones as real history grows; admin work grows roughly with users × transactions.

### Medium — Type checking and lint cannot protect changes
There are 97 literal `as any` escapes across 29 source files, excluding generated types. `planningApi.ts` casts the entire database client to `any`; Pro inventory casts table names; many admin and partner queries do the same. Project lint currently reports 285 errors and 30 warnings, predominantly explicit `any`, so a clean new warning is hard to distinguish.

**Cost:** renamed or missing database fields can compile and fail only for users, while the permanently red lint check stops being a useful safety gate.

### Medium — Inventory and legacy data paths have diverged
Mon stock uses `products` through `stockApi.ts`; Pro inventory directly reads and writes a separate `inventory_items` table inside `ProInventory.tsx`. Pro therefore does not share the newer sale, offline, margin, photo, or error-handling behavior. Separately, `src/lib/storage.ts` is an unused localStorage transaction/auth implementation, and `src/test/example.test.ts` is only a placeholder.

**Cost:** fixes must be repeated or reach only one group of users, while abandoned alternatives make the correct data path harder to identify.

### Medium — Large files mix unrelated responsibilities
`Record.tsx` is 1,172 lines covering four activities, categories, keypad, voice, receipt scanning, stock, credit, charts, and pending entries. `Admin.tsx` is 1,032 lines and still contains several major tabs despite earlier extraction. `i18n.ts` is 1,872 lines alongside newer separate dictionaries.

**Cost:** a small sale or admin change can regress unrelated flows, and reviews become slower and less reliable.

### Medium — Critical workflows lack automated regression tests
The 33 passing tests cover pure calculations and rules. There are no automated tests around queue draining, failed edit/delete behavior, debt repayment plus income, savings contribution grouping, or the final server-side grading/certificate operation.

**Cost:** the exact failures that damage money records can return unnoticed and require repeated manual testing.

### Lower — Styling bypasses the design tokens
Raw hex/HSL values and fixed Tailwind palette colors appear in borrower, Pro, partner, admin, and showcase screens; for example Record's chart colors and pending cards, Pro dashboard metrics, and partner badges.

**Cost:** palette changes produce inconsistent screens, and light-only contrast fixes do not apply everywhere.

## Security scan status

The current `lov_pgscan` and `app_mcp` scans report no findings. The deep scans (`agent_security_v2` and `app_mcp_deep`) are dated 2026-11-10 and are stale; the supply-chain result is also stale. This review is not a security assessment or a claim that the app is secure. Run a fresh deep scan from the Security tab.

## Ordered implementation plan

Each step lands independently, keeps the app usable, and is checked in the preview before the next step.

### 1. Remove confirmed dead code
Delete the unreferenced `src/lib/storage.ts` and placeholder example test; check for other unreferenced files only where imports prove they are unused.

**Verify:** repository-wide import search, all tests, lint comparison, and normal sign-in/record/history smoke checks.

### 2. Make financial writes truthful and retry-safe
Add regression tests first. Queue only genuine connectivity failures for transaction edits/deletes and surface permanent rejections immediately. Make debt repayment and savings contribution atomic or idempotently grouped, preserving their offline behavior and existing totals. Apply the same retry contract to credit-sale debt plus stock.

**Verify:** tests for server rejection, connection loss after each write, retry without duplicates, and app flows confirming paid/credit sales, repayment, contribution, debt, income, and stock with inventory both on and off.

### 3. Restore typed data access and a usable lint gate
Regenerate database types through the backend type workflow; do not hand-edit generated files. Replace casts in financial, offline, auth, learning, and inventory access first, then the remaining modules. Separate genuine third-party typing exceptions with narrow documented types.

**Verify:** generated types match the backend, typecheck, lint reaches a clean baseline, and all tests pass.

### 4. Consolidate inventory and transaction access
Route Mon stock and Pro inventory through shared typed data-access functions while preserving Pro-only fields and current screens. Remove direct duplicate transaction queries where a shared query can provide the same result.

**Verify:** product add/edit/delete, quantities, photos, margins, best sellers, paid/credit sales, offline retry, and Pro inventory behave as before, now using the shared paths.

### 5. Bound and paginate data loading
Use recent/ranged queries for dashboard calculations, paginate History and partner transaction lists, and move admin aggregates to bounded/server-side queries. Keep explicit full exports complete rather than silently truncating them, and preserve last-known data offline.

**Verify:** identical totals and exports against a seeded large dataset, working pagination, offline reload, and no uncapped browser query on the reviewed screens.

### 6. Split large modules and finish token cleanup
Extract Record's entry methods and sale orchestration, finish extracting Admin tabs, and organize translation dictionaries by domain without changing wording. Replace hardcoded component colors with semantic tokens, retaining intentional PDF/certificate and showcase-specific assets where appropriate.

**Verify:** all tests and lint, then browser smoke checks for manual/voice/photo entry, stock/credit, every admin tab, language switching, and visual comparison of the touched screens.
