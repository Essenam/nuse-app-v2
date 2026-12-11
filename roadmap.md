# Approved code-review repairs

## Requested deployment verification
- [x] Apply pending migrations 0020 and 0021; verified history hashes, columns, functions, trigger, quota table, index and server-only access. The tool also recorded identical 0020 SQL as migration 0022.
- [x] Redeploy login-with-pin, tts-elevenlabs, transcribe-voice and scan-receipt; deployment succeeded and invalid-input/authentication checks returned expected errors without modifying accounts or consuming AI quota.
- [x] Check whether migrations 0015–0018 are applied (0015–0017 applied; 0018 pending).
- [x] Apply pending migration 0018 (also recorded by the tool as identical migration 0019); verify history, nine cascading foreign keys, triggers, and indexes.
- [x] Redeploy change-pin and delete-my-account (deployment tool confirmed success).
- [ ] Retrieve original PostgreSQL NOTICE messages: the migration tool did not return them and available local logs contain none.

- [x] 1. Remove confirmed dead code and verify the preview.
- [x] 2. Make financial writes truthful and retry-safe; add regression tests.
- [x] 3. Restore typed data access and a usable lint gate (zero errors; 27 existing warnings remain).
- [x] 4. Consolidate inventory and transaction access without losing Pro fields.
  - Restored missing Pro storage without lesson seed content; verified stock, goals, learning, dashboard and reports.
- [x] 5. Bound and paginate history, reporting, and aggregate loading.
  - Verified 1,010 entries, exact totals, 50-to-100 history pagination, full export, and retention while going offline.
- [x] 6. Split large modules and complete semantic-token cleanup on reviewed operational screens.
  - Verified a saved sale through history, extracted admin tabs, mobile entry panels, and language switching; all 1,916 dictionary entries preserved.

## External verification limits
- [ ] Fully offline reopening: the development server cannot serve a reload after network is disabled; requires the published app's offline asset cache.
- [ ] Fresh deep security scan: existing deep results are stale; requires a scan from the Security tab.

Microphone recording and receipt recognition services were not exercised in this pass; their entry panels were checked.

Each stage must pass tests and its preview checks before the next stage.