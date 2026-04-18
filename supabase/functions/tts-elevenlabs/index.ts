// Public TTS proxy for ElevenLabs. Returns raw MP3 bytes.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const DEFAULT_VOICE = "XB0fDUnXU5powFXDhCwa"; // Charlotte
const MODEL = "eleven_multilingual_v2";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "ELEVENLABS_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body.text !== "string" || body.text.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'text' field" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (body.text.length > 5000) {
      return new Response(
        JSON.stringify({ error: "Text too long (max 5000 chars)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate voiceId — alphanumeric only, max 64 chars — to prevent path injection.
    const VOICE_ID_RE = /^[a-zA-Z0-9]{1,64}$/;
    let voiceId = DEFAULT_VOICE;
    if (typeof body.voiceId === "string" && body.voiceId.length > 0) {
      if (!VOICE_ID_RE.test(body.voiceId)) {
        return new Response(
          JSON.stringify({ error: "invalid_voice_id" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      voiceId = body.voiceId;
    }

    const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`;
    const elRes = await fetch(url, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: body.text,
        model_id: MODEL,
        voice_settings: {
          stability: 0.55,
          similarity_boost: 0.75,
          style: 0.35,
          use_speaker_boost: true,
          speed: 1.0,
        },
      }),
    });

    if (!elRes.ok) {
      const errText = await elRes.text();
      console.error("ElevenLabs error", elRes.status, errText);
      const status = elRes.status === 429 ? 429 : elRes.status === 402 ? 402 : 500;
      const errorCode = status === 429 ? "rate_limited" : status === 402 ? "credits_exhausted" : "tts_failed";
      return new Response(
        JSON.stringify({ error: errorCode }),
        { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const audio = await elRes.arrayBuffer();
    return new Response(audio, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("tts-elevenlabs unhandled", err);
    return new Response(
      JSON.stringify({ error: "internal_error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
