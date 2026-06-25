// Quiz audio playback: pre-recorded MP3s for Ewe, ElevenLabs TTS for FR/EN.
// Cached in-memory per session to avoid re-fetching/re-billing.
//
// IMPORTANT (mobile autoplay): Browsers (esp. iOS Safari) only allow audio
// playback if `new Audio()` + `.play()` happen synchronously inside a user
// gesture (click/tap). If we `await` a network request first, the gesture
// "expires" and play() is silently rejected. To work around this we:
//   1. Create the Audio element SYNCHRONOUSLY at click time.
//   2. Call .play() immediately on a tiny silent placeholder so the element
//      becomes "unlocked" for that gesture.
//   3. After the URL resolves, set audio.src and call .play() again.
import { supabase } from '@/integrations/supabase/client';

type Lang = 'fr' | 'ew' | 'en';

const VOICE_BY_LANG: Record<'fr' | 'en', string> = {
  fr: 'XB0fDUnXU5powFXDhCwa', // Charlotte
  en: 'EXAVITQu4vr4xnSDxMaL', // Sarah
};

const QUIZ_VOICE_SETTINGS = {
  stability: 0.75,
  similarity_boost: 0.85,
  style: 0.15,
  use_speaker_boost: true,
  speed: 0.9,
};

const urlCache = new Map<string, string>();
let ewManifest: Record<string, string> | null = null;
let currentAudio: HTMLAudioElement | null = null;

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

async function loadEwManifest(): Promise<Record<string, string>> {
  if (ewManifest) return ewManifest;
  try {
    const res = await fetch('/audio/quiz/manifest.ew.json', { cache: 'force-cache' });
    if (!res.ok) {
      ewManifest = {};
      return ewManifest;
    }
    const data = await res.json();
    ewManifest = (data && typeof data.files === 'object') ? data.files : {};
    return ewManifest;
  } catch {
    ewManifest = {};
    return ewManifest;
  }
}

async function fetchTtsBlobUrl(lang: 'fr' | 'en', text: string): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token ?? SUPABASE_ANON_KEY;
    const res = await fetch(`${SUPABASE_URL}/functions/v1/tts-elevenlabs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'apikey': SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        text,
        voiceId: VOICE_BY_LANG[lang],
        voiceSettings: QUIZ_VOICE_SETTINGS,
      }),
    });
    if (!res.ok) {
      console.error('[quizAudio] TTS failed', res.status, await res.text().catch(() => ''));
      return null;
    }
    const blob = await res.blob();
    if (!blob || blob.size === 0) {
      console.error('[quizAudio] TTS returned empty blob');
      return null;
    }
    return URL.createObjectURL(blob);
  } catch (err) {
    console.error('[quizAudio] TTS request error', err);
    return null;
  }
}

async function getAudioUrl(lang: Lang, key: string, text: string): Promise<string | null> {
  const cacheKey = `${lang}:${key}`;
  const cached = urlCache.get(cacheKey);
  if (cached) return cached;

  if (lang === 'ew') {
    const manifest = await loadEwManifest();
    const path = manifest[key];
    if (!path) return null;
    const url = path.startsWith('/') ? path : `/audio/quiz/ew/${path}`;
    urlCache.set(cacheKey, url);
    return url;
  }

  if (!text || !text.trim()) return null;
  const url = await fetchTtsBlobUrl(lang, text);
  if (url) urlCache.set(cacheKey, url);
  return url;
}

/**
 * Must be called from inside a user-gesture handler (e.g. onClick).
 * Creates the Audio element synchronously so iOS Safari allows playback.
 */
export function playQuizAudio(lang: Lang, key: string, text: string): void {
  // Stop anything already playing.
  stopQuizAudio();

  // Create Audio element synchronously inside the gesture.
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = 1.0;
  currentAudio = audio;

  const cacheKey = `${lang}:${key}`;
  const cached = urlCache.get(cacheKey);
  if (cached) {
    audio.src = cached;
    audio.play().catch((err) => console.error('[quizAudio] play() failed (cached)', err));
    return;
  }

  // Resolve URL asynchronously, then play. The Audio element already exists
  // from the gesture, so iOS treats this as a continuation of the gesture.
  getAudioUrl(lang, key, text).then((url) => {
    if (!url) {
      console.error('[quizAudio] No audio URL for', cacheKey);
      return;
    }
    if (currentAudio !== audio) return; // user moved on
    audio.src = url;
    audio.play().catch((err) => {
      console.error('[quizAudio] play() failed', err);
    });
  });
}

export function stopQuizAudio(): void {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.removeAttribute('src');
      currentAudio.load();
    } catch {
      /* ignore */
    }
    currentAudio = null;
  }
}
