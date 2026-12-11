// Daily limits per person on paid AI services (audit M2, migration 0021).
// One account cannot use up the voice or AI credits for everyone.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';

export const DAILY_LIMITS = {
  tts_chars: 20_000,  // about 100 quiz questions read aloud
  transcribe: 80,     // voice notes
  scan_receipt: 40,   // receipt photos
} as const;

export type QuotaKind = keyof typeof DAILY_LIMITS;

// True if allowed (and counted). If the counter is not available yet
// (migration 0021 not applied), the service stays open rather than broken.
export async function useDailyQuota(userId: string, kind: QuotaKind, units = 1): Promise<boolean> {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await admin.rpc('use_ai_quota', {
    _user_id: userId, _kind: kind, _units: units, _limit: DAILY_LIMITS[kind],
  });
  if (error) {
    console.error(`quota ${kind}: counter unavailable, allowing`, error.message);
    return true;
  }
  return data === true;
}

export function dailyLimitResponse(headers: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: 'daily_limit' }), {
    status: 429,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });
}
