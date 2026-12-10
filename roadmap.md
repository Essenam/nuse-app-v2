# Approved code-review repairs

- [x] 1. Remove confirmed dead code and verify the preview.
- [x] 2. Make financial writes truthful and retry-safe; add regression tests.
- [ ] 3. Restore typed data access and a usable lint gate.
- [ ] 4. Consolidate inventory and transaction access without losing Pro fields.
- [ ] 5. Bound and paginate history, reporting, and aggregate loading.
- [ ] 6. Split large modules and complete semantic-token cleanup.

Each stage must pass tests and its preview checks before the next stage.