// Audit H3: after wrong PINs were tried on her account, she is warned at her
// next sign-in and can change her PIN right away.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const invoke = vi.fn();
const verifyOtp = vi.fn(async (..._args: unknown[]) => ({ error: null as unknown }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
    auth: { verifyOtp: (...a: unknown[]) => verifyOtp(...a), signOut: vi.fn() },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }),
  },
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ profile: { id: 'a', must_change_pin: false } }) }));

import PinChangeBanner, { WRONG_TRIES_KEY } from '@/components/PinChangeBanner';
import Login from '@/pages/Login';
import { LanguageProvider } from '@/lib/LanguageContext';
import { rememberUser } from '@/lib/rememberedUser';
import { countdown, waitLabel } from '@/lib/lockoutTime';

describe('wrong-PIN warning', () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); localStorage.setItem('nuse_lang', 'fr'); invoke.mockReset(); });

  it('nothing is shown when no wrong PIN was tried', () => {
    const { container } = render(<PinChangeBanner />);
    expect(container.textContent).toBe('');
  });

  it('warns her with the number of wrong tries and offers to change the PIN', () => {
    sessionStorage.setItem(WRONG_TRIES_KEY, '7');
    render(<PinChangeBanner />);
    expect(screen.getByRole('alert').textContent).toMatch(/7 PIN incorrect/);
    expect(screen.getByRole('button', { name: 'Changer le PIN' })).toBeTruthy();
  });

  it('closing it means it does not come back', () => {
    sessionStorage.setItem(WRONG_TRIES_KEY, '3');
    render(<PinChangeBanner />);
    fireEvent.click(screen.getByLabelText('Annuler'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(sessionStorage.getItem(WRONG_TRIES_KEY)).toBeNull();
  });

  it('sign-in stores the count from the server before the app opens', async () => {
    rememberUser('+22890123456', 'Chantal');
    invoke.mockResolvedValue({ data: { ok: true, token_hash: 'th', wrong_tries: 4 }, error: null });
    verifyOtp.mockImplementation(async (..._args: unknown[]) => { expect(sessionStorage.getItem(WRONG_TRIES_KEY)).toBe('4'); return { error: null }; });
    render(<LanguageProvider><Login /></LanguageProvider>);
    fireEvent.change(screen.getByLabelText('Entrez votre code PIN à 4 chiffres'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connexion' }));
    await waitFor(() => expect(verifyOtp).toHaveBeenCalled());
  });

  it('shows the progressive lockout time to wait', async () => {
    rememberUser('+22890123456', 'Chantal');
    invoke.mockResolvedValue({ data: { error: 'too_many_attempts', seconds_left: 3600 }, error: null });
    render(<LanguageProvider><Login /></LanguageProvider>);
    fireEvent.change(screen.getByLabelText('Entrez votre code PIN à 4 chiffres'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connexion' }));
    await waitFor(() => expect(screen.getByText(/Attendez 1 h puis/)).toBeTruthy());
    expect(screen.getByRole('button', { name: '1:00:00' })).toBeTruthy();
  });
});

describe('lockout wording', () => {
  it('says minutes, then hours', () => {
    expect(waitLabel(15 * 60)).toBe('15 min');
    expect(waitLabel(3600)).toBe('1 h');
    expect(waitLabel(24 * 3600)).toBe('24 h');
    expect(countdown(899)).toBe('14:59');
    expect(countdown(24 * 3600 - 1)).toBe('23:59:59');
  });
});
