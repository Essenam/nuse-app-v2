// Feature flags. Flip values here to toggle behavior across the app.
// IMPORTANT: When changing PHONE_VERIFICATION_REQUIRED, also update the
// PHONE_VERIFICATION_REQUIRED env var on the `signup-verified-user` edge function
// to keep frontend and backend in sync.
export const PHONE_VERIFICATION_REQUIRED = false;

// Nuse v2: women sign up on their own (phone, first name, PIN). For now the phone
// number is not checked by a code (PHONE_VERIFICATION_REQUIRED = false), so the
// signup-verified-user function needs the secret PHONE_VERIFICATION_REQUIRED=false.
// Before a public launch, add an automatic SMS or WhatsApp code and turn both on.
export const SELF_SIGNUP_ENABLED = true;

// Wrong-PIN attempts allowed before the phone number is locked (server enforced).
export const LOGIN_MAX_ATTEMPTS = 5;
