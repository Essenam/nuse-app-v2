/**
 * SpeakButton — a small 🔊 tap-to-hear button.
 *
 * For Ewe (and future local languages): plays a pre-recorded static file from
 * /audio/{lang}/{key}.m4a  →  .mp3  →  .wav  (tries each in order).
 *
 * For other languages: falls back to the tts-elevenlabs edge function.
 *
 * Only renders when the user has the Audio Guide enabled.
 * Fails silently — never breaks the surrounding UI.
 */
import { useState, useRef } from 'react';
import { Volume2, Loader2 } from 'lucide-react';
import { translations, t } from '@/lib/i18n';
import { getAudioGuideEnabled, getAudioGuideLanguage } from '@/lib/voiceSettings';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

// In-memory cache: cacheKey → playable object URL (or null = confirmed missing)
const audioCache = new Map<string, string | null>();

/** Languages that use pre-recorded static files instead of ElevenLabs. */
const STATIC_AUDIO_LANGS = new Set(['ewe', 'mina', 'kabye']);

/** Try each extension in order; return the URL of the first that loads, or null. */
async function findStaticFile(lang: string, key: string): Promise<string | null> {
  for (const ext of ['m4a', 'mp3', 'wav']) {
    const url = `/audio/${lang}/${key}.${ext}`;
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok) return url;
    } catch {
      // network error — skip
    }
  }
  return null;
}

async function fetchElevenLabs(text: string): Promise<string> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

  // The voice service needs her session: the public key alone is refused (401).
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('not signed in');
  const res = await fetch(`${supabaseUrl}/functions/v1/tts-elevenlabs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      apikey: supabaseKey,
    },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) throw new Error(`tts error ${res.status}`);
  const buffer = await res.arrayBuffer();
  const blob = new Blob([buffer], { type: 'audio/mpeg' });
  return URL.createObjectURL(blob);
}

interface Props {
  /** i18n key — the static file name and the text key used for TTS fallback */
  textKey: string;
  /** Optional extra class names */
  className?: string;
}

export function SpeakButton({ textKey, className = '' }: Props) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const enabled = getAudioGuideEnabled(user?.id);
  if (!enabled) return null;

  const audioLang = getAudioGuideLanguage(user?.id);
  const cacheKey = `${audioLang}:${textKey}`;

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // don't bubble to the card's onClick
    if (loading) return;

    // Stop any currently playing clip
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setLoading(true);
    try {
      let playUrl: string | null = audioCache.get(cacheKey) ?? undefined!;

      if (playUrl === undefined) {
        // Not yet checked — resolve now
        if (STATIC_AUDIO_LANGS.has(audioLang)) {
          // Try pre-recorded file first
          playUrl = await findStaticFile(audioLang, textKey);
        }

        if (!playUrl) {
          // Fall back to ElevenLabs for non-static languages (or missing static files)
          if (!STATIC_AUDIO_LANGS.has(audioLang)) {
            const langBlock =
              (translations as Record<string, Record<string, string>>)[audioLang] ??
              (translations as Record<string, Record<string, string>>).fr ??
              (translations as Record<string, Record<string, string>>).en;
            const text = langBlock?.[textKey];
            if (text) playUrl = await fetchElevenLabs(text);
          }
        }

        // Cache the result (null = confirmed not available, so we don't retry)
        audioCache.set(cacheKey, playUrl ?? null);
      }

      if (!playUrl) return; // no audio available — silent

      const audio = new Audio(playUrl);
      audioRef.current = audio;
      // Don't revoke object URLs that came from static files (they're just paths)
      audio.play();
    } catch (err) {
      console.error('SpeakButton error', err);
      // silent fail
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      aria-label={t('ariaHearInLocalLanguage')}
      className={`inline-flex items-center justify-center w-7 h-7 rounded-full bg-card/60 hover:bg-card/90 active:bg-card transition-colors ${className}`}
    >
      {loading
        ? <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
        : <Volume2 className="w-3.5 h-3.5 text-primary" />}
    </button>
  );
}
