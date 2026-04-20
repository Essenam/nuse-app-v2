

## Linking clients to MFIs — revised model

User's rule: **a client is only linked to an MFI when the MFI is paying for them.** Until then, no link. Self-service link from the client side is removed.

### Three entry points for linking (all create a real link only when paid)

1. **Admin links a client to an MFI** (super admin, from admin panel)
   - Used when admin has proof the MFI is sponsoring this client.
2. **MFI staff adds a client they're paying for** (from partner dashboard)
   - Owner/officer enters the client's phone → if a profile exists, link it; if not, create a placeholder invite that auto-links on signup.
3. **Client self-declares an existing loan** (no link)
   - On the You page, a borrower can record "I have a loan with X" + amount/term/lender name as **informational only**. This stores a `self_declared_lender` text + loan details on their profile / a new `self_declared_loans` table. **It does NOT set `mfi_id`.** A note in the UI: "This will become an official link once your MFI confirms sponsorship."

### Remove from previous plan
- **Remove Path 2** (client picks their MFI from a dropdown). Replaced by self-declaration that doesn't link.
- Onboarding step 3 ("Are you with a microfinance partner?"): change to **"Do you currently have a loan?"** — collects info, doesn't link.

### Database changes
- New table `self_declared_loans` (user_id, lender_name, amount, term_months, monthly_payment, started_on, notes, created_at). RLS: users CRUD own rows; MFI staff read for managed clients; admins read all.
- No change to `profiles.mfi_id` semantics — it stays as the "officially sponsored by" link.
- Optional: `client_link_requests` table later if MFI staff want to request linking with admin approval. **Skip for now.**

### Files to change
- `src/lib/mfiApi.ts`: add `listOrgClients`, `unlinkClient`, `linkClientByPhone(orgId, phone)` (used by partner + admin), `listSelfDeclaredLoans`, `addSelfDeclaredLoan`.
- `src/components/admin/MfiOrgDetailSheet.tsx`: add **Clients** section — list linked clients, "Add by phone" button, per-row Unlink.
- `src/pages/partner/PartnerClients.tsx`: add **"Add client"** button → phone input → calls `linkClientByPhone` (RPC, security-definer, scoped to caller's org).
- `src/pages/Onboarding.tsx`: replace MFI-picker step with "Do you have an existing loan?" form that writes to `self_declared_loans`.
- `src/pages/You.tsx`: add **"My loans"** card showing self-declared loans + "Add a loan" button. No MFI picker.
- New RPC `link_client_to_org(_phone, _org_id)`: security-definer, checks caller is owner/officer of `_org_id` (or admin), looks up profile by phone, sets `mfi_id` only if currently null. Returns status: `linked` | `already_linked_other` | `no_profile_found`.

### Borrower UX copy
- On the loan declaration form: "Already have a loan? Tell us about it so we can track repayments alongside your business. If your microfinance partner sponsors you on NUSE, they'll appear here automatically."

### Out of scope (deferred)
- MFI-issued invites for unregistered phones.
- Admin approval workflow for partner-initiated link requests.
- Billing/payment proof tracking — for now the link is a trust-based admin/owner action.

