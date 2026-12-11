import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { getSetting, SETTING_ADMIN_WHATSAPP } from '@/lib/appSettings';
import { openWhatsApp, formatMessage } from '@/lib/whatsapp';
import { MessageCircle } from 'lucide-react';
import Brand from '@/components/Brand';
import { PhoneInput } from '@/components/PhoneInput';
import { defaultLanguageForCountry } from '@/lib/defaultLanguageForCountry';
import { setLanguage, getLanguage } from '@/lib/i18n';
import LangToggle from '@/components/LangToggle';
import { countdown, waitLabel } from '@/lib/lockoutTime';
import { WRONG_TRIES_KEY } from '@/components/PinChangeBanner';
import { getRememberedUser, forgetRememberedUser, maskPhone } from '@/lib/rememberedUser';
import { defaultCurrencyForCountry } from '@/lib/defaultCurrencyForCountry';
import { PHONE_VERIFICATION_REQUIRED, SELF_SIGNUP_ENABLED, LOGIN_MAX_ATTEMPTS } from '@/lib/featureFlags';
import {
  submitPinResetRequest,
} from '@/lib/pilotAuth';
import type { Country } from 'react-phone-number-input';
import { errorMessage } from '@/lib/errors';

// The PIN is verified server-side by the login-with-pin edge function, which
// returns a one-time token we exchange for a session. The PIN is never used as
// an auth password and never leaves this request.
async function errorCodeFrom(err: unknown, data: unknown): Promise<string | undefined> {
  if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') return data.error;
  const ctx = err && typeof err === 'object' && 'context' in err ? err.context as Response | undefined : undefined;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json();
      if (body?.error) return body.error as string;
    } catch { /* not JSON */ }
  }
  return undefined;
}

async function signInWithTokenHash(tokenHash: string) {
  return supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
}

type SignupStep = 'phone' | 'verify' | 'profile';

export default function Login() {
  const { changeLanguage } = useLanguage();
  const [isSignup, setIsSignup] = useState(false);

  // The person who last signed in on this phone: she only types her PIN.
  const [remembered, setRemembered] = useState(getRememberedUser);
  const forgetMe = () => { forgetRememberedUser(); setRemembered(null); setLoginPhone(''); setPin(''); setError(''); };

  // Login state
  const [loginPhone, setLoginPhone] = useState(() => getRememberedUser()?.phone ?? '');
  const [loginCountry, setLoginCountry] = useState<Country | undefined>();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Signup state
  const [step, setStep] = useState<SignupStep>('phone');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupCountry, setSignupCountry] = useState<Country | undefined>();
  // Language is chosen once, at sign-up. Until she picks one, it follows her country.
  const [langPicked, setLangPicked] = useState(false);
  useEffect(() => {
    if (!isSignup || langPicked || !signupCountry) return;
    const l = defaultLanguageForCountry(signupCountry);
    setLanguage(l); changeLanguage(l);
  }, [isSignup, langPicked, signupCountry, changeLanguage]);
  const [waLink, setWaLink] = useState<string | null>(null);
  const [waOpened, setWaOpened] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verifyToken, setVerifyToken] = useState<string | null>(null);
  const [codeRequestId, setCodeRequestId] = useState<string | null>(null);
  const [signupName, setSignupName] = useState('');
  const [signupPin, setSignupPin] = useState('');

  // Lockout state
  const [lockSeconds, setLockSeconds] = useState(0);

  // Forgot-PIN state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [adminWhatsapp, setAdminWhatsapp] = useState<string | null>(null);
  const [resetName, setResetName] = useState('');
  const [resetPhone, setResetPhone] = useState(() => getRememberedUser()?.phone ?? '');

  useEffect(() => {
    if (!forgotOpen) return;
    getSetting(SETTING_ADMIN_WHATSAPP).then(setAdminWhatsapp).catch(() => setAdminWhatsapp(null));
  }, [forgotOpen]);

  // Countdown while the number is locked out.
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const id = setInterval(() => {
      setLockSeconds((s) => {
        const next = s - 1;
        if (next <= 0) { setError(''); return 0; }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [lockSeconds]);

  const resetSignup = () => {
    setStep('phone');
    setSignupPhone('');
    setWaLink(null);
    setWaOpened(false);
    setOtpCode('');
    setVerifyToken(null);
    setSignupName('');
    setSignupPin('');
    setError('');
  };

  // ───────── Login (existing user) ─────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pin.length !== 4) { setError(t('enterPin')); return; }
    setLoading(true);
    try {
      // PIN is checked server-side (hashed + rate limited), then exchanged for a session.
      const { data: loginData, error: loginErr } = await supabase.functions.invoke('login-with-pin', {
        body: { phone: loginPhone, pin },
      });
      const code = await errorCodeFrom(loginErr, loginData);
      let signInErr: unknown = loginErr || (code ? new Error(code) : null);

      if (!code && loginData?.token_hash) {
        // Set before signing in: the app opens as soon as the session exists.
        const wrong = Number(loginData.wrong_tries) || 0;
        if (wrong > 0) sessionStorage.setItem(WRONG_TRIES_KEY, String(wrong));
        const { error: otpErr } = await signInWithTokenHash(loginData.token_hash);
        if (otpErr) sessionStorage.removeItem(WRONG_TRIES_KEY);
        signInErr = otpErr;
      }

      if (code === 'too_many_attempts') {
        const secs = Number(loginData?.seconds_left) || 15 * 60;
        setPin('');
        setLockSeconds(secs);
        setError(t('accountLocked', { wait: waitLabel(secs) }));
        return;
      }

      if (signInErr) {
        // Lockout counting happens on the server; it tells us how many tries are left.
        setPin('');
        const left = code === 'invalid_credentials' && loginData?.attempts_left != null
          ? Math.max(0, Math.min(LOGIN_MAX_ATTEMPTS, Number(loginData.attempts_left)))
          : 0;
        setError(
          left > 0 && left <= 3
            ? `${t('incorrectLogin')} ${t('attemptsLeft', { count: left })}`
            : t('incorrectLogin'),
        );
        return;
      }

      setLockSeconds(0);
    } catch (err: unknown) {
      setError(errorMessage(err) || t('incorrectLogin'));
    } finally {
      setLoading(false);
    }
  };

  // ───────── Signup step 1: phone → request code (or skip if verification disabled) ─────────
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!signupPhone || signupPhone.length < 7) { setError(t('invalidPhone')); return; }
    if (!PHONE_VERIFICATION_REQUIRED) {
      setStep('profile');
      return;
    }
    setLoading(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('request-phone-code', {
        body: { phone: signupPhone },
      });
      if (fnErr) {
        const errCode = await errorCodeFrom(fnErr, data);
        if (errCode === 'phone_already_registered') setError(t('phoneAlreadyRegistered'));
        else if (errCode === 'admin_whatsapp_not_configured') setError(t('adminWhatsappNotConfigured'));
        else setError(t('adminWhatsappNotConfigured'));
        return;
      }
      if (data?.error === 'phone_already_registered') { setError(t('phoneAlreadyRegistered')); return; }
      if (data?.error === 'admin_whatsapp_not_configured') { setError(t('adminWhatsappNotConfigured')); return; }
      if (!data?.waLink) { setError(t('adminWhatsappNotConfigured')); return; }
      setWaLink(data.waLink);
      setCodeRequestId(typeof data.request_id === 'string' ? data.request_id : null);
      setStep('verify');
    } catch (err: unknown) {
      setError(errorMessage(err) || t('adminWhatsappNotConfigured'));
    } finally {
      setLoading(false);
    }
  };

  // ───────── Signup step 2: open wa.me + verify code ─────────
  const handleOpenWhatsApp = () => {
    if (!waLink) return;
    window.open(waLink, '_blank', 'noopener,noreferrer');
    setWaOpened(true);
  };

  const handleVerifyCode = async () => {
    setError('');
    if (otpCode.length !== 6) { setError(t('invalidCode')); return; }
    setLoading(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('verify-phone-code', {
        body: { phone: signupPhone, code: otpCode, request_id: codeRequestId },
      });
      if (fnErr || !data?.token) {
        const errCode = data?.error;
        if (errCode === 'code_expired') setError(t('codeExpired'));
        else if (errCode === 'too_many_attempts') setError(t('tooManyAttempts'));
        else setError(t('invalidCode'));
        return;
      }
      setVerifyToken(data.token);
      setStep('profile');
    } catch {
      setError(t('invalidCode'));
    } finally {
      setLoading(false);
    }
  };

  // ───────── Signup step 3: name + PIN → create user + auto-login ─────────
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!signupName.trim()) return;
    if (signupPin.length !== 4) { setError(t('enterPin')); return; }
    if (PHONE_VERIFICATION_REQUIRED && !verifyToken) { setError(t('codeExpired')); setStep('phone'); return; }
    setLoading(true);
    try {
      const language = getLanguage();
      const currency = defaultCurrencyForCountry(signupCountry);
      const body: Record<string, unknown> = {
        phone: signupPhone, name: signupName.trim(), pin: signupPin, language, currency,
      };
      if (verifyToken) body.token = verifyToken;
      const { data, error: fnErr } = await supabase.functions.invoke('signup-verified-user', { body });
      if (fnErr || data?.error) {
        const code = data?.error;
        if (code === 'phone_already_registered') setError(t('phoneAlreadyRegistered'));
        else if (code === 'token_expired' || code === 'invalid_token') { setError(t('codeExpired')); setStep('phone'); }
        else setError(t('incorrectLogin'));
        return;
      }
      // Auto-login with the one-time token the server minted for this new account.
      if (data?.token_hash) {
        const { error: otpErr } = await signInWithTokenHash(data.token_hash);
        if (otpErr) setError(t('incorrectLogin'));
      } else {
        setError(t('incorrectLogin'));
      }
    } catch (err: unknown) {
      setError(errorMessage(err) || t('incorrectLogin'));
    } finally {
      setLoading(false);
    }
  };

  // ───────── Forgot PIN ─────────
  if (forgotOpen) {
    const canSend = resetName.trim().length > 0 && resetPhone.trim().length > 0;
    const handleSendReset = async () => {
      if (!canSend || resetBusy) return;
      setResetBusy(true);
      setError('');
      try {
        // Always record the request in the admin queue, so it is never lost
        // even if WhatsApp does not open on her phone.
        await submitPinResetRequest(resetName, resetPhone);
        setResetSent(true);
      } catch {
        setError(t('resetRequestFailed'));
      } finally {
        setResetBusy(false);
      }
      if (adminWhatsapp) {
        const msg = formatMessage(t('contactAdminMessageFrom'), {
          name: resetName.trim(), phone: resetPhone.trim(),
        });
        openWhatsApp(adminWhatsapp, msg);
      }
    };
    return (
      <div className="min-h-dvh bg-background flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center mb-8">
            <Brand size="md" showWordmark />
            <p className="text-muted-foreground text-lg mt-2">{t('forgotPin')}</p>
          </div>
          <p className="text-sm text-foreground/80 text-center mb-6">{t('forgotPinHelp')}</p>
          <div className="space-y-3 mb-4">
            <Input placeholder={t('yourName')} value={resetName} onChange={e => setResetName(e.target.value)} className="h-12" autoComplete="name" />
            <Input type="tel" placeholder={t('yourPhone')} value={resetPhone} onChange={e => setResetPhone(e.target.value)} className="h-12" autoComplete="tel" inputMode="tel" />
          </div>
          <Button onClick={handleSendReset} disabled={!canSend || resetBusy} className="w-full h-12 gap-2 bg-success text-success-foreground hover:bg-success/90 mb-3">
            <MessageCircle className="w-4 h-4" />
            {resetBusy ? '...' : t('contactAdminWhatsapp')}
          </Button>
          {resetSent && <p className="text-sm text-success text-center mb-3">{t('resetRequestSaved')}</p>}
          {error && <p className="text-sm text-destructive text-center mb-3">{error}</p>}
          <Button variant="outline" onClick={() => { setForgotOpen(false); setResetSent(false); setError(''); }} className="w-full h-12">← {t('backToLogin')}</Button>
        </div>
      </div>
    );
  }

  // ───────── Signup closed during the pilot (admin creates accounts) ─────────
  if (isSignup && !SELF_SIGNUP_ENABLED) {
    return (
      <div className="min-h-dvh bg-background flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <div className="flex flex-col items-center mb-6">
            <Brand size="md" showWordmark />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2">{t('signupClosedTitle')}</h2>
          <p className="text-sm text-muted-foreground mb-6">{t('signupClosedHelp')}</p>
          <Button variant="outline" onClick={() => setIsSignup(false)} className="w-full h-12">
            ← {t('backToLogin')}
          </Button>
        </div>
      </div>
    );
  }

  // ───────── Signup wizard ─────────
  if (isSignup) {
    return (
      <div className="min-h-dvh bg-background flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center mb-6">
            <Brand size="lg" showWordmark />
            <p className="text-muted-foreground text-lg mt-2">{t('getStarted')}</p>
            {step === 'phone' && <div className="mt-3"><LangToggle onPick={() => setLangPicked(true)} /></div>}
          </div>

          {step === 'phone' && (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">{t('signupStepPhone')}</h2>
              <p className="text-sm text-muted-foreground">{t('signupStepPhoneHelp')}</p>

              <PhoneInput
                value={signupPhone}
                onChange={setSignupPhone}
                onCountryChange={setSignupCountry}
                placeholder={t('phone')}
              />
              {error && <p className="text-destructive text-sm text-center">{error}</p>}
              <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>
                {loading ? '...' : t('continueAction')}
              </Button>
              <button type="button" onClick={() => { setIsSignup(false); resetSignup(); }} className="w-full text-center text-sm text-muted-foreground underline">
                {t('welcomeBack')} →
              </button>
            </form>
          )}

          {step === 'verify' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">{t('signupStepVerify')}</h2>
              <p className="text-sm text-muted-foreground">{t('signupStepVerifyHelp')}</p>

              <Button onClick={handleOpenWhatsApp} className="w-full h-12 gap-2 bg-success text-success-foreground hover:bg-success/90">
                <MessageCircle className="w-4 h-4" />
                {t('openWhatsAppToSend')}
              </Button>

              {waOpened && (
                <div className="space-y-3 pt-2">
                  <p className="text-sm font-medium text-foreground text-center">{t('enter6DigitCode')}</p>
                  <div className="flex justify-center">
                    <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                      <InputOTPGroup>
                        {[0,1,2,3,4,5].map(i => <InputOTPSlot key={i} index={i} className="h-12 w-10 text-lg" />)}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {error && <p className="text-destructive text-sm text-center">{error}</p>}
                  <Button onClick={handleVerifyCode} disabled={loading || otpCode.length !== 6} className="w-full h-12 text-base font-semibold">
                    {loading ? '...' : t('verify')}
                  </Button>
                  <button
                    type="button"
                    onClick={() => { setOtpCode(''); setWaOpened(false); setStep('phone'); setWaLink(null); setError(''); }}
                    className="w-full text-center text-sm text-primary underline"
                  >
                    {t('sendNewCode')}
                  </button>
                </div>
              )}

              <button type="button" onClick={() => { resetSignup(); setIsSignup(false); }} className="w-full text-center text-sm text-muted-foreground underline">
                ← {t('backToLogin')}
              </button>
            </div>
          )}

          {step === 'profile' && (
            <form onSubmit={handleCreateAccount} className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">{t('signupStepProfile')}</h2>
              <p className="text-sm text-muted-foreground">{t('signupStepProfileHelp')}</p>
              <Input placeholder={t('name')} value={signupName} onChange={e => setSignupName(e.target.value)} className="h-12 text-base" required autoComplete="name" />
              <div>
                <Input
                  placeholder="● ● ● ●"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={signupPin}
                  onChange={e => setSignupPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="h-12 text-center text-2xl tracking-[0.5em] font-bold"
                  required
                />
                <p className="text-xs text-muted-foreground mt-1 text-center">{t('chooseYourPin')}</p>
              </div>
              {error && <p className="text-destructive text-sm text-center">{error}</p>}
              <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>
                {loading ? '...' : t('createAccount')}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ───────── Login (existing user) ─────────
  return (
    <div className="min-h-dvh bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Brand size="lg" showWordmark />
          <p className="text-muted-foreground text-lg mt-2">
            {remembered?.firstName ? t('welcomeBackName', { name: remembered.firstName }) : t('welcomeBack')}
          </p>
          {remembered && (
            <p className="mt-1 text-sm text-muted-foreground tabular-nums" aria-label={t('phone')}>{maskPhone(remembered.phone)}</p>
          )}
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          {!remembered && (
            <PhoneInput
              value={loginPhone}
              onChange={setLoginPhone}
              onCountryChange={setLoginCountry}
              placeholder={t('phone')}
            />
          )}
          <div>
            <Input
              placeholder="● ● ● ●"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              autoFocus={!!remembered}
              aria-label={t('enterPin')}
              onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="h-12 text-center text-2xl tracking-[0.5em] font-bold"
              required
            />
            <p className="text-xs text-muted-foreground mt-1 text-center">{t('enterPin')}</p>
          </div>
          {error && <p className="text-destructive text-sm text-center">{error}</p>}
          <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading || lockSeconds > 0}>
            {loading
              ? '...'
              : lockSeconds > 0
                ? countdown(lockSeconds)
                : t('login')}
          </Button>
          <button type="button" onClick={() => { setForgotOpen(true); setError(''); }} className="w-full text-center text-sm text-primary underline">
            {t('forgotPin')}
          </button>
          {remembered && (
            <button type="button" onClick={forgetMe} className="w-full text-center text-sm text-muted-foreground underline">
              {t('notYouOtherNumber')}
            </button>
          )}
          {SELF_SIGNUP_ENABLED && !remembered && (
            <button type="button" onClick={() => { setIsSignup(true); setError(''); resetSignup(); }} className="w-full text-center text-sm text-primary underline">
              {t('createAccount')}
            </button>
          )}
        </form>
        <p className="text-center mt-6">
          <a href="/partner" className="text-[11px] text-muted-foreground/50 hover:text-muted-foreground">
            Partner / MFI sign in →
          </a>
        </p>
      </div>
    </div>
  );
}
