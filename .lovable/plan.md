
User wants: (1) clear, smooth, not-too-fast TTS for quiz audio, and (2) ability to use their own pre-recorded Ewe audio files for quizzes instead of generated TTS.

## Plan

### 1. Tune TTS for clarity and pacing (FR + EN)
In `supabase/functions/tts-elevenlabs/index.ts`, accept optional `voice_settings` overrides from the caller, and in `Learn.tsx` send slower/clearer settings for quiz audio:
- `stability: 0.75` (more consistent, less variable)
- `similarity_boost: 0.85`
- `style: 0.15` (less stylized = clearer)
- `speed: 0.9` (slightly slower)
- `use_speaker_boost: true`
- Model stays `eleven_multilingual_v2` (best for FR; we won't use it for Ewe)

Also pick clearer default voices per language (e.g. Sarah `EXAVITQu4vr4xnSDxMaL` for EN, Charlotte for FR — already default). Pass `voiceId` from client per language.

### 2. Pre-recorded Ewe audio support
Ewe is not supported by ElevenLabs TTS, so the user will provide MP3s. Plan:

- **Storage**: place files under `public/audio/quiz/ew/lesson-{N}/` with a fixed naming convention:
  - `q{questionIndex}-question.mp3` (e.g. `q0-question.mp3`)
  - `q{questionIndex}-opt{optionIndex}.mp3` (e.g. `q0-opt2.mp3`)
  - Plus `feedback-correct.mp3`, `feedback-wrong.mp3`, `wellDone.mp3`, `perfect.mp3`
- **Manifest**: add `public/audio/quiz/manifest.ew.json` listing which files exist, so the app can fall back gracefully if a file is missing.
- **Playback logic** in `Learn.tsx`: 
  - if `language === 'ew'` AND the expected file exists in the manifest → play the static MP3 from `/audio/quiz/ew/...`
  - else → call `tts-elevenlabs` (FR/EN path)
- Same caching layer (in-memory Map) wraps both sources so behavior is identical.

### 3. Admin upload helper (optional, lightweight)
Add a small section in the existing **Admin → Voice** tab: a per-lesson uploader that lets the admin drop the Ewe MP3s. They get uploaded to a public Supabase storage bucket `quiz-audio` under `ew/lesson-{N}/...`, and the manifest is regenerated. This avoids the user having to manually place files in `/public`. 

If the user prefers to just hand me the files and I drop them into `/public`, we skip this step — quicker but less self-service.

### 4. Files touched
- `supabase/functions/tts-elevenlabs/index.ts` — accept `voiceSettings` + `voiceId` from body
- `src/pages/Learn.tsx` — slower TTS settings, language-aware audio source (pre-recorded for EW, TTS for FR/EN), per-language voice IDs
- `public/audio/quiz/manifest.ew.json` — new (empty initially, filled when files arrive)
- (optional) `src/components/admin/VoiceCorrectionsTab.tsx` or new `QuizAudioTab.tsx` for upload UI + new storage bucket migration

### Question for you (pick one)
- **A**: I'll just send you the Ewe MP3s and you drop them into the project — no admin UI. Fastest.
- **B**: Build the admin uploader with a `quiz-audio` storage bucket so I can manage Ewe (and future language) audio myself.

If you don't answer, I'll go with **A** since you said "I will send the ewe audios" — implies you're handing them over directly.
