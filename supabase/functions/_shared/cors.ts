/**
 * Shared CORS headers for all Nuse edge functions.
 *
 * Set the ALLOWED_ORIGINS secret (comma-separated) to the app domains that may
 * call the functions, e.g.:
 *   https://nuse-app.lovable.app,https://id-preview--81ec0ebf-0448-4a6c-8be1-3e174d330dc1.lovable.app
 * (ALLOWED_ORIGIN, single value, is also honoured for backward compatibility.)
 * When neither is set (local development) it falls back to '*'.
 */
const allowedOrigins = (
  Deno.env.get('ALLOWED_ORIGINS') ??
  Deno.env.get('ALLOWED_ORIGIN') ??
  '*'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

/**
 * Lovable-hosted preview/published origins and the Nuse custom domain
 * (nuseapp.com and its subdomains, e.g. app.nuseapp.com) are always allowed.
 */
function isLovableOrigin(origin: string): boolean {
  return /^https:\/\/[a-z0-9-]+\.(lovable\.app|lovableproject\.com)$/.test(origin) ||
    /^https:\/\/([a-z0-9-]+\.)?nuseapp\.com$/.test(origin);
}

/** Origin-reflecting CORS headers for a specific request. */
export function getCorsHeaders(req?: Request): Record<string, string> {
  const requestOrigin = req?.headers.get('Origin') ?? '';
  const allow = allowedOrigins.includes('*')
    ? '*'
    : allowedOrigins.includes(requestOrigin) || isLovableOrigin(requestOrigin)
      ? requestOrigin
      : (allowedOrigins[0] ?? '*');
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, ' +
      'x-supabase-client-platform, x-supabase-client-platform-version, ' +
      'x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  };
}

/** Static fallback (first allowed origin) for code paths without the request. */
export const corsHeaders: Record<string, string> = getCorsHeaders();

export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }
  return null;
}
