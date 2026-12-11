import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders } from '../_shared/cors.ts';
import { useDailyQuota, dailyLimitResponse } from '../_shared/quota.ts';
// Authenticated TTS proxy for ElevenLabs. Returns raw MP3 bytes.

const DEFAULT_VOICE = "XB0fDUnXU5powFXDhCwa"; // Charlotte
// Only the voices the app uses (src/lib/quizAudio.ts), so nobody can run up
// costs with other, possibly pricier, voices (audit M2).
const ALLOWED_VOICES = new Set([DEFAULT_VOICE, "EXAVITQu4vr4xnSDxMaL" /* Sarah */]);
const MODEL = "eleven_multilingual_v2";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    // Require an authenticated user — prevents anonymous abuse of ElevenLabs credits.
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "unauthorized" }),
        { status: 401, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.slice("Bearer ".length).trim();
    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      return new Response(
        JSON.stringify({ error: "unauthorized" }),
        { status: 401, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "ELEVENLABS_API_KEY not configured" }),
        { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }



    const body = await req.json().catch(() => null);
    if (!body || typeof body.text !== "string" || body.text.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'text' field" }),
        { status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }
    if (body.text.length > 5000) {
      return new Response(
        JSON.stringify({ error: "Text too long (max 5000 chars)" }),
        { status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // Only known voices (this also rules out any path injection).
    let voiceId = DEFAULT_VOICE;
    if (typeof body.voiceId === "string" && body.voiceId.length > 0) {
      if (!ALLOWED_VOICES.has(body.voiceId)) {
        return new Response(
          JSON.stringify({ error: "invalid_voice_id" }),
          { status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }
      voiceId = body.voiceId;
    }

    // Daily limit per person, counted in characters (what ElevenLabs bills).
    if (!(await useDailyQuota(String(claimsData.claims.sub), "tts_chars", body.text.length))) {
      return dailyLimitResponse(getCorsHeaders(req));
    }

    // Default voice settings — tuned for clarity and a calm, unhurried pace.
    const defaultSettings = {
      stability: 0.75,
      similarity_boost: 0.85,
      style: 0.15,
      use_speaker_boost: true,
      speed: 0.9,
    };
    // Allow caller to override individual fields, with safe clamping.
    const clamp = (n: unknown, min: number, max: number, fallback: number) => {
      const v = typeof n === "number" ? n : Number(n);
      if (!Number.isFinite(v)) return fallback;
      return Math.min(max, Math.max(min, v));
    };
    const incoming = (body.voiceSettings && typeof body.voiceSettings === "object") ? body.voiceSettings : {};
    const voice_settings = {
      stability: clamp(incoming.stability, 0, 1, defaultSettings.stability),
      similarity_boost: clamp(incoming.similarity_boost, 0, 1, defaultSettings.similarity_boost),
      style: clamp(incoming.style, 0, 1, defaultSettings.style),
      use_speaker_boost: typeof incoming.use_speaker_boost === "boolean" ? incoming.use_speaker_boost : defaultSettings.use_speaker_boost,
      speed: clamp(incoming.speed, 0.7, 1.2, defaultSettings.speed),
    };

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
        voice_settings,
      }),
    });

    if (!elRes.ok) {
      const errText = await elRes.text();
      console.error("ElevenLabs error", elRes.status, errText);
      const status = elRes.status === 429 ? 429 : elRes.status === 402 ? 402 : 500;
      const errorCode = status === 429 ? "rate_limited" : status === 402 ? "credits_exhausted" : "tts_failed";
      return new Response(
        JSON.stringify({ error: errorCode }),
        { status, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const audio = await elRes.arrayBuffer();
    return new Response(audio, {
      status: 200,
      headers: {
        ...getCorsHeaders(req),
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("tts-elevenlabs unhandled", err);
    return new Response(
      JSON.stringify({ error: "internal_error" }),
      { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
});
