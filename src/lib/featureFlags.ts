// Feature flags. Flip values here to toggle behavior across the app.
// IMPORTANT: When changing PHONE_VERIFICATION_REQUIRED, also update the
// PHONE_VERIFICATION_REQUIRED env var on the `signup-verified-user` edge function
// to keep frontend and backend in sync.
export const PHONE_VERIFICATION_REQUIRED = false;

// Pilot: accounts are created by the Nuse admin only, so public self-signup is
// closed. Nobody can register with someone else's phone number.
// Set to true (and PHONE_VERIFICATION_REQUIRED too) to reopen public signup.
export const SELF_SIGNUP_ENABLED = false;

// Wrong-PIN attempts allowed before the phone number is locked (server enforced).
export const LOGIN_MAX_ATTEMPTS = 5;
