
## Plan: Receipt OCR with Lovable AI

Wire the Photo tab in `src/pages/Record.tsx` to real receipt scanning using Lovable AI (Gemini vision). Pick a photo → send to edge function → AI returns `{ amount, description, suggestedCategory }` → prefill the form.

### 1. New edge function: `supabase/functions/scan-receipt/index.ts`
- Accepts `{ imageBase64, type, categories, language }` from the client.
- Calls Lovable AI Gateway (`google/gemini-2.5-flash`, multimodal) with:
  - System prompt: "You extract data from a receipt/transaction photo for a small West African business tracker. Currency is CFA."
  - User content: text instruction + `image_url` part with the base64 data URL.
  - Tool calling with a strict schema for structured output:
    ```
    { amount: number, description: string, suggested_category_id: string | null, confidence: "low"|"medium"|"high" }
    ```
  - Pass the user's category list (id + label) so the model can pick the closest match, or return null.
- Handle 429 (rate limit) and 402 (credits) → return clean JSON errors.
- Standard CORS headers; `verify_jwt = false` (default).
- Uses `LOVABLE_API_KEY` (already auto-provisioned via Lovable Cloud — no secret prompt needed).

### 2. Update `src/pages/Record.tsx` — Photo tab
- Replace the stub `handlePhoto` with real flow:
  1. Open camera/file picker (existing pattern).
  2. Read file → resize to max ~1600px (canvas) → convert to base64 JPEG (~80% quality) to keep payload small.
  3. Show local preview thumbnail + "Scanning…" spinner state.
  4. Call `supabase.functions.invoke('scan-receipt', { body: { imageBase64, type, categories: [{id,label}], language } })`.
  5. On success: prefill `amount`, `description`, and `category` (if a match returned). Toast "Receipt scanned — please verify".
  6. On 429/402/error: toast a friendly message and let the user fill manually.
- Keep the manual fields visible after scanning so the user can correct anything before saving.
- Add a "Retake / Choose another" button after a photo is loaded.

### 3. UX details
- Loading state disables Save until scan completes (or user edits manually).
- Confidence "low" → show subtle hint "Please double-check the values".
- Works for both Take Photo and Upload Photo buttons (same handler).
- No changes to DB schema; saving still goes through existing `saveTransaction`.

### Technical notes
- Model: `google/gemini-2.5-flash` (good multimodal, cheap, fast). Fallback to `google/gemini-2.5-pro` only if quality issues appear.
- Use tool-calling (not "return JSON" prompt) for reliable structured output, per Lovable AI guidance.
- Image downscaling done client-side to stay well under request limits and reduce latency.
- Category matching: model receives `[{id, label}]` and must return one of those ids or null — never invent new ids.

### Files touched
- New: `supabase/functions/scan-receipt/index.ts`
- Edited: `src/pages/Record.tsx`
- Edited: `src/lib/i18n.ts` (add `scanning`, `scanFailed`, `verifyValues` strings in en/fr/ewe)
