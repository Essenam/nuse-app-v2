// The person who last used Nuse on this phone, so the next sign-in only asks
// for the PIN. Only the phone number and first name are kept; the PIN never is.
// Kept after sign-out on purpose; removed by "Ce n'est pas vous ?" and when
// the account is deleted.
const KEY = 'nuse:device:lastUser';

export type RememberedUser = { phone: string; firstName: string };

export function getRememberedUser(): RememberedUser | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return v && typeof v.phone === 'string' && /\d{6,}/.test(v.phone)
      ? { phone: v.phone, firstName: typeof v.firstName === 'string' ? v.firstName : '' }
      : null;
  } catch {
    return null;
  }
}

export function rememberUser(phone: string | null | undefined, name: string | null | undefined) {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length < 6) return;
  const firstName = (name || '').trim().split(/\s+/)[0] || '';
  localStorage.setItem(KEY, JSON.stringify({ phone: '+' + digits, firstName }));
}

export function forgetRememberedUser() {
  localStorage.removeItem(KEY);
}

// "+228 •• •• 34 56": enough for her to recognise her number, not to read it.
export function maskPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  const last4 = d.slice(-4);
  const cc = d.length > 8 ? d.slice(0, d.length - 8) : '';
  return `${cc ? '+' + cc + ' ' : ''}•• •• ${last4.slice(0, 2)} ${last4.slice(2)}`;
}
