// ElevenLabs Scribe v2 transcription proxy.
// Accepts multipart form: file (audio blob), language ("en"|"fr"|"ewe"), keywords (optional comma-separated)
// Requires a valid Supabase user JWT — unauthenticated callers are rejected.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { useDailyQuota, dailyLimitResponse } from '../_shared/quota.ts';

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

// Map app language codes to ElevenLabs ISO 639-3 codes.
const LANG_MAP: Record<string, string> = {
  en: 'eng',
  fr: 'fra',
  ewe: 'ewe',
  mina: 'ewe', // Mina is closely related — best available model
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  // ── Auth: require a valid Supabase user JWT ──────────────────────────────
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
      headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user?.id) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
      headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }
  // ────────────────────────────────────────────────────────────────────────

  try {
    const apiKey = Deno.env.get('ELEVENLABS_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'ELEVENLABS_API_KEY not configured' }), {
        status: 500,
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const form = await req.formData();
    const file = form.get('file');
    const language = String(form.get('language') ?? 'en');
    const keywordsRaw = String(form.get('keywords') ?? '');

    if (!(file instanceof Blob)) { // a File is a Blob
      return new Response(JSON.stringify({ error: 'Missing audio file' }), {
        status: 400,
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // A voice note is a few seconds; 10 MB is several minutes (audit M2).
    if (file.size > MAX_AUDIO_BYTES) {
      return new Response(JSON.stringify({ error: 'audio_too_large' }), {
        status: 413,
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    if (!(await useDailyQuota(userData.user.id, 'transcribe'))) {
      return dailyLimitResponse(getCorsHeaders(req));
    }

    const apiForm = new FormData();
    apiForm.append('file', file, (file as File).name ?? 'audio.webm');
    apiForm.append('model_id', 'scribe_v2');

    const lang = LANG_MAP[language];
    if (lang) apiForm.append('language_code', lang);

    // biased_keywords boosts recognition of niche / domain vocabulary
    // (very useful for Ewe + market items).
    const keywords = keywordsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 100);
    if (keywords.length > 0) {
      apiForm.append('biased_keywords', JSON.stringify(keywords));
    }

    const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: apiForm,
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('ElevenLabs STT error', res.status, errText);
      return new Response(
        JSON.stringify({ error: 'transcription_failed', status: res.status, detail: errText }),
        { status: res.status === 429 ? 429 : 502, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } },
      );
    }

    const data = await res.json();
    return new Response(
      JSON.stringify({ text: data?.text ?? '', language_code: data?.language_code ?? lang }),
      { status: 200, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } },
    );
  } catch (e) {
    console.error('transcribe-voice fatal', e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'unknown' }), {
      status: 500,
      headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }
});
