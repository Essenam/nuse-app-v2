// ElevenLabs Scribe v2 transcription proxy.
// Accepts multipart form: file (audio blob), language ("en"|"fr"|"ewe"), keywords (optional comma-separated)
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// Map app language codes to ElevenLabs ISO 639-3 codes.
const LANG_MAP: Record<string, string> = {
  en: 'eng',
  fr: 'fra',
  ewe: 'ewe',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('ELEVENLABS_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'ELEVENLABS_API_KEY not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const form = await req.formData();
    const file = form.get('file');
    const language = String(form.get('language') ?? 'en');
    const keywordsRaw = String(form.get('keywords') ?? '');

    if (!(file instanceof File) && !(file instanceof Blob)) {
      return new Response(JSON.stringify({ error: 'Missing audio file' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiForm = new FormData();
    apiForm.append('file', file, (file as File).name ?? 'audio.webm');
    apiForm.append('model_id', 'scribe_v2');

    const lang = LANG_MAP[language];
    if (lang) apiForm.append('language_code', lang);

    // biased_keywords is a JSON array of strings — boosts recognition of
    // niche / domain vocabulary (very useful for Ewe + market items).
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
        { status: res.status === 429 ? 429 : 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const data = await res.json();
    return new Response(
      JSON.stringify({ text: data?.text ?? '', language_code: data?.language_code ?? lang }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (e) {
    console.error('transcribe-voice fatal', e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'unknown' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
