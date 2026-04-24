

## Goal
Enable the Voice tab in the Record entry sheet so users can record speech, get it transcribed (French primary, EN/EW also work since the backend already supports them), and have the amount + description auto-filled.

## Why this is small
The full pipeline is already implemented in `src/pages/Record.tsx`:
- `startVoice` / `stopVoice` (MediaRecorder)
- `transcribeBlob` (calls `transcribe-voice` edge function with `language` + `keywords`)
- Transcript editor + "Confirm" button that appends to description
- Amount auto-extraction from spoken digits
- Optional "help improve Ewe" correction upload to `voice-corrections` bucket

The edge function `supabase/functions/transcribe-voice/index.ts` already maps `fr → fra` for ElevenLabs Scribe v2 and `ELEVENLABS_API_KEY` is set.

**The only thing blocking it is the `disabled` flag + `bientôt` badge on the Voice tab trigger** (lines 482–488 of `Record.tsx`).

## Changes

### 1. `src/pages/Record.tsx` — enable the tab (lines 482–488)
Replace:
```tsx
<TabsTrigger value="voice" disabled className="opacity-60">
  <span className="flex items-center gap-1">
    {t('voice')}
    <span className="text-[9px] bg-muted text-muted-foreground px-1 py-0.5 rounded">
      bientôt
    </span>
  </span>
</TabsTrigger>
```
with a normal enabled trigger:
```tsx
<TabsTrigger value="voice">{t('voice')}</TabsTrigger>
```

### 2. Small UX safety tweak (same file)
- When the user switches **away** from the voice tab while still recording, call `stopVoice()` so the mic doesn't stay hot. Hook into the `Tabs onValueChange` already present.
- Disable the **Save** button while `transcribing` (currently only blocked while `scanning`) — prevents saving with a stale empty amount mid-transcription. Update the disabled prop on the Save button (line 637).

### 3. i18n sanity check — `src/lib/i18n.ts`
Verify these keys exist in **fr / en / ew** (most already do based on the code paths). Add any that are missing:
`voice`, `tapToRecord`, `listening`, `transcribing`, `transcribeFailed`, `voiceNotSupported`, `micPermissionDenied`, `transcriptHeading`, `editTranscript`, `confirmTranscript`, `correctionThanks`.

If a key is already defined, leave it alone — French is the priority per the request, so at minimum every key above must have a `fr` value.

## What is intentionally NOT changed
- The Photo tab stays disabled with `bientôt` (out of scope).
- The edge function is unchanged — already correct for FR.
- No new dependencies, no schema changes, no new edge functions.
- `voice-corrections` bucket + `voice_corrections` table already exist and are used by the existing confirm-transcript flow.

## Manual test plan (after deploy)
1. Open Record → tap "My sales" or "My expenses" → switch to **Voice** tab.
2. Tap mic, say in French: *« Trois mille cinq cents francs, vente de tomates »*.
3. Tap mic again to stop → transcript appears in editable textarea, amount field auto-fills with the first detected number.
4. Edit transcript if needed → tap **Confirmer** → text moves into description.
5. Pick a category → **Enregistrer** → entry appears in "Today's entries".

## Files touched
- `src/pages/Record.tsx` (enable tab, auto-stop on tab switch, disable Save while transcribing)
- `src/lib/i18n.ts` (only if any of the listed keys are missing in `fr`)

