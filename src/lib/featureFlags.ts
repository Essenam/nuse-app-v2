// Feature flags. Flip values here to toggle behavior across the app.
// IMPORTANT: When changing PHONE_VERIFICATION_REQUIRED, also update the
// PHONE_VERIFICATION_REQUIRED env var on the `signup-verified-user` edge function
// to keep frontend and backend in sync.
export const PHONE_VERIFICATION_REQUIRED = false;
