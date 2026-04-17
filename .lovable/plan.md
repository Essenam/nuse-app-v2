
## Plan: TTS edge function + Remotion render pipeline

The `ELEVENLABS_API_KEY` is already a Supabase secret. I'll wrap it in an edge function and have the Remotion script call that instead of ElevenLabs directly. Then generate all 6 French voiceovers, build the Ama composition, and render the videos.

### 1. New edge function: `supabase/functions/tts-elevenlabs/index.ts`
- Public (no JWT) — only callable with the right shape; returns raw MP3 bytes
- Body: `{ text: string, voiceId?: string }` (default voice = Charlotte `XB0fDUnXU5powFXDhCwa`)
- Calls ElevenLabs `eleven_multilingual_v2`, French-tuned voice settings
- Returns `audio/mpeg` binary with CORS headers
- Handles 429 / 402 / errors cleanly

### 2. Update `remotion/scripts/tts.mjs`
- Replace direct ElevenLabs call with a `fetch` to `https://pvnbhyjzfpkqupohftgn.supabase.co/functions/v1/tts-elevenlabs`
- No API key needed in the sandbox — auth handled by the function
- Still writes `remotion/public/audio/<lesson>/line-N.mp3` + `manifest.json` with ffprobe durations
- Run it once to generate all 6 lessons of audio

### 3. Build Remotion composition with Ama
- `remotion/src/MainVideo.tsx`: drives a per-lesson scene from `manifest.json`
  - Cream background, gold/terracotta accents
  - Ama PNG (pose switches per line: greet → explain → notebook → money → think → celebrate)
  - Animated speech bubble with the line text (French), gentle spring entrance
  - `<Audio>` track per line, sequenced using durations from manifest
  - Title card (2s) + outro card (1.5s)
- `remotion/src/Root.tsx`: register `lesson-1`…`lesson-6`, duration computed from each manifest
- 1080×1920, 30fps

### 4. Render
- Run `remotion/scripts/render-all.mjs` (already exists) → outputs `public/videos/lesson-{1..6}.mp4`
- Overwrites the current text-only videos

### 5. QA
- Convert frame samples of each MP4 to PNG via ffmpeg, inspect for layout/clipping
- Confirm audio is present and synced

### Files touched
- New: `supabase/functions/tts-elevenlabs/index.ts`
- Edited: `remotion/scripts/tts.mjs`, `remotion/src/MainVideo.tsx`, `remotion/src/Root.tsx`
- New: `remotion/public/audio/**` (generated)
- Replaced: `public/videos/lesson-{1..6}.mp4`

### Trade-offs
- Slower setup than passing the key directly to the sandbox, but the function persists and is reusable later (e.g. for in-app voice features)
- Function is unauthenticated to keep the build script simple; ElevenLabs cost is bounded by your account quota. We can lock it down later if needed.
