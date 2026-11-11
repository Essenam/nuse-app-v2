# Nuse

**Business tools for women entrepreneurs in informal markets, starting in Togo, growing across West Africa, and built to be adapted around the world.**

Nuse helps women entrepreneurs record sales and expenses by voice, receipt photo, or keypad; understand business performance; and learn through accessible audio content. It is designed for low-literacy needs and unreliable connectivity.

Our product starts with the realities of women entrepreneurs in Togo's informal economy. Our ambition is to make Nuse useful and adaptable for entrepreneurs across West Africa and beyond.

## What Nuse does

| Feature | Status |
|---|---|
| Voice transaction entry in French and English | Live |
| Receipt photo digitization | Live |
| Manual entry with custom CFA keypad | Live |
| Offline transaction capture and sync | Live |
| Business analytics (sales, expenses, balance) | Live |
| Product profitability | Planned |
| CSV and PDF export of a user's own records | Live |
| Learning videos, including Éwé lessons | Live |
| Tap-to-hear Éwé audio on most screens, including quiz questions and answers | Planned |
| Partner dashboard | Live |
| Éwé, Kabyè, and Mina voice features | Planned |
| Revenue and expense forecasting | Planned |
| Health-savings and Insurance planning | Live |

Éwé is one of Togo's two national languages. Today, Éwé is available in lesson videos. Next, we plan a speaker button on most screens: in quizzes, for example, a woman will tap to hear each question and answer in Éwé, then tap to choose, with no reading needed. Éwé speech transcription and synthesis are also planned.

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                 Client tier (PWA / mobile web)                   │
│  React 18 · TypeScript 5 · Vite 5 · Tailwind CSS · TanStack Query │
│  IndexedDB (idb-keyval) · Service Worker (Workbox)                │
└───────────────┬──────────────────────────────┬───────────────────┘
                │ HTTPS (REST / PostgREST)      │ HTTPS (multipart / JSON)
                ▼                               ▼
┌──────────────────────────────┐  ┌────────────────────────────────┐
│ Database & auth (Supabase)   │  │ Edge functions (Deno)          │
│ PostgreSQL + row-level       │  │ • transcribe-voice             │
│ security · JWT auth          │  │ • scan-receipt                 │
│                              │  │ • tts-elevenlabs               │
└──────────────────────────────┘  └────────────────────────────────┘
```

The current MVP uses ElevenLabs for French and English speech-to-text and audio, and a configurable OpenAI-compatible vision API for receipt extraction. Voice and receipt processing require an internet connection; keypad entry works fully offline. e will transition to open-source models once testing confirms they meet our accuracy, reliability, and local-language accessibility requirements.


## How it works

### Voice entry
- The browser records Opus audio (`MediaRecorder`; MP4 on iOS) and sends it to the authenticated `transcribe-voice` edge function, which rejects anonymous calls.
- Transcription is biased with up to 100 domain keywords (the user's categories, "CFA", "francs", market vocabulary).
- **Deterministic amount parser** (`src/lib/spokenAmount.ts`), with no LLM, so amounts are reproducible and can't be hallucinated. It normalises accents and case, merges digit groups (`"5 000"` → `5000`), maps French/English number words including irregular forms (`quatre-vingts`, `soixante-dix`), and returns the largest number so a quantity ("un sac de riz à 5 000") never overrides the price.

### Receipt digitization
- Images are downscaled in the browser to a maximum of 1600 px (JPEG quality 0.85) to save data.
- The `scan-receipt` edge function enforces an 8 MB limit and asks the vision model for strict JSON: amount, description, a category limited to the user's own category IDs, and a confidence level.

### Offline-first sync
- Each transaction gets a client-generated UUID before sending, so retries never create duplicates.
- Failed or offline writes go to an IndexedDB queue (`src/lib/offlineQueue.ts`), drained on reconnect, on app resume, and every 60 seconds, with a lock against overlapping syncs (`src/hooks/useSyncQueue.tsx`).
- Permanent errors (invalid data, HTTP 400/404/409/422) are removed and shown to the user; transient errors are retried up to 20 times.
- A service worker caches the app shell so Nuse opens without a connection.

## Privacy and data

- Row-level security restricts users to their own financial records.
- Authenticated edge functions handle external AI requests.
- Users can export their records in CSV or PDF.
- Nuse does not save raw receipt images to its own storage. Images are sent to the configured vision provider for processing, subject to that provider's terms.
- Nuse does not provide medical diagnoses or treatment recommendations.

## Run locally

Prerequisites: Node.js 18+ and the Supabase CLI.

```bash
git clone <repository-url> nuse
cd nuse
npm install
cp .env.example .env
npm run dev
```

Configure client variables in `.env` and provider secrets in Supabase's server-side environment. Never put API secrets in client-side code.

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public Supabase key |
| `ELEVENLABS_API_KEY` | Speech-to-text and text-to-speech |
| `VISION_API_BASE_URL` | Vision provider endpoint (any OpenAI-compatible API) |
| `VISION_API_KEY` | Server-side vision API key |
| `VISION_MODEL` | Vision model name |

## Open-source roadmap

Nuse's application code is open source under MIT, and its core stack (React, PostgreSQL, Supabase, Deno, Workbox) is open source too. Three AI features currently use commercial APIs. Our plan is to move each one to an open model once it matches current accuracy on our own test sets:

| Capability | Today | Open-source target |
|---|---|---|
| Receipt extraction | Configurable vision API | Open OCR (Tesseract / PaddleOCR) + Nuse parser, or an open vision model; switching models is a configuration change |
| Éwé, Kabyè, Mina speech-to-text | Not yet available | HLlama / Umbaji open-source models |
| French/English speech-to-text | ElevenLabs | Whisper (open weights) |
| Text-to-speech | ElevenLabs | Open voice models for Togolese languages, with Umbaji |

Modules designed for reuse outside Nuse:
- `spokenAmount`: French/English spoken-amount parser for CFA transactions
- `offlineQueue` + `useSyncQueue`: idempotent offline write queue for Supabase/PostgREST
- *(Planned)* health-savings calculator and AMU enrolment flows

Third-party APIs, models, and datasets have their own licenses and terms.

## Partners

- **Umbaji / HLlama**: open-source AI for Togolese languages

## Contributing

Issues and pull requests are welcome. Please open an issue to discuss significant changes.

## License

MIT © 2026 Esse Komlanvi. See [`LICENSE`](LICENSE).
