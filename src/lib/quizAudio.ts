// Quiz audio playback: pre-recorded MP3s for Ewe, ElevenLabs TTS for FR/EN.
// Cached in-memory per session to avoid re-fetching/re-billing.
import { supabase } from '@/integrations/supabase/client';

type Lang = 'fr' | 'ew' | 'en';

// Clear, calm voices per language. Charlotte for FR (warm, neutral),
// Sarah for EN (clear, friendly). Ewe never uses TTS.
const VOICE_BY_LANG: Record<'fr' | 'en', string> = {
  fr: 'XB0fDUnXU5powFXDhCwa', // Charlotte
  en: 'EXAVITQu4vr4xnSDxMaL', // Sarah
};

// Slow + clear settings sent to the edge function.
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

async function getAudioUrl(lang: Lang, key: string, text: string): Promise<string | null> {
  const cacheKey = `${lang}:${key}`;
  const cached = urlCache.get(cacheKey);
  if (cached) return cached;

  // Ewe → static MP3 only. No TTS fallback (model can't pronounce it well).
  if (lang === 'ew') {
    const manifest = await loadEwManifest();
    const path = manifest[key];
    if (!path) return null;
    const url = path.startsWith('/') ? path : `/audio/quiz/ew/${path}`;
    urlCache.set(cacheKey, url);
    return url;
  }

  // FR / EN → ElevenLabs TTS
  if (!text || !text.trim()) return null;
  try {
    const { data, error } = await supabase.functions.invoke('tts-elevenlabs', {
      body: {
        text,
        voiceId: VOICE_BY_LANG[lang],
        voiceSettings: QUIZ_VOICE_SETTINGS,
      },
    });
    if (error || !data) return null;
    // The function returns raw MP3 bytes. supabase-js wraps it as a Blob.
    const blob = data instanceof Blob ? data : new Blob([data as ArrayBuffer], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    urlCache.set(cacheKey, url);
    return url;
  } catch {
    return null;
  }
}

export async function playQuizAudio(lang: Lang, key: string, text: string): Promise<void> {
  const url = await getAudioUrl(lang, key, text);
  if (!url) return;
  stopQuizAudio();
  const audio = new Audio(url);
  currentAudio = audio;
  try {
    await audio.play();
  } catch {
    /* ignore autoplay/user-gesture errors */
  }
}

export function stopQuizAudio(): void {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      /* ignore */
    }
    currentAudio = null;
  }
}
