
User wants the educational videos built starting in **French** (not English as I originally proposed). Makes sense — this is NUSE for West African women entrepreneurs, where French is the dominant business language.

## Plan: 6 educational videos in French (Remotion)

### Approach
Generate 6 short branded explainer videos (~20-25s each, vertical 1080x1920) using Remotion. French v1; English + Ewe can follow later.

### 1. Pull lesson content
Read `src/lib/i18n.ts` to extract the exact French text for the 6 lesson titles, descriptions, and key quiz takeaways. Each video script derives from this so it matches what users read.

### 2. Visual direction (NUSE brand)
- **Palette**: warm gold primary, terracotta accent, cream background, deep brown text
- **Format**: 1080×1920 vertical, 30fps, ~700 frames each
- **Typography**: bold display font (e.g. Fraunces or Bricolage) + clean sans (e.g. Inter) via `@remotion/google-fonts`
- **Motion**: gentle springs, big readable type, generous spacing, designed for low-literacy users on small phones
- **Currency in examples**: CFA

### 3. Video structure (each lesson)
- Title card (~2s): emoji icon + lesson title in French
- 2-3 illustrated key points with animated icons + big numbers
- Closing takeaway card (~2s): one-line tip

### 4. Build
- Scaffold `remotion/` project per skill setup (musl compositor fix, ffmpeg symlinks)
- One parametric `MainVideo.tsx` driven by `lessonId` prop with French copy
- 6 scene files (one per lesson) sharing layout + motion system
- Render script renders all 6 to `public/videos/lesson-1.mp4` … `lesson-6.mp4` inside the Lovable project
- Each MP4 ~1-3 MB

### 5. Wire into the app
- Update `lessons` array in `src/pages/Learn.tsx` to set `videoUrl: '/videos/lesson-N.mp4'` for each
- Existing `<video controls>` element handles playback — no other UI changes needed

### Files touched
- New: `remotion/` (source kept for re-renders / future languages)
- New: `public/videos/lesson-1.mp4` … `lesson-6.mp4`
- Edited: `src/pages/Learn.tsx`

### Trade-offs
- **French only** for v1. EN + Ewe = 12 more renders; better as a follow-up so we can review French quality first.
- **Animated text + icons**, not live footage — on-brand and easy to re-render.
- Adds ~10-15 MB to bundle. Acceptable for the learning section; can move to Cloud storage later if needed.
