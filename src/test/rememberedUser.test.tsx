// Sign-in simplification: the language is asked only at sign-up, and once she
// has signed in on this phone, she only types her PIN.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { forgetRememberedUser, getRememberedUser, maskPhone, rememberUser } from '@/lib/rememberedUser';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
    auth: { verifyOtp: vi.fn(async () => ({ error: null })), signOut: vi.fn() },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }),
  },
}));

import Login from '@/pages/Login';
import { LanguageProvider } from '@/lib/LanguageContext';

const show = () => render(<LanguageProvider><Login /></LanguageProvider>);

describe('remembering who used this phone', () => {
  beforeEach(() => localStorage.clear());

  it('keeps only the number (normalised) and the first name', () => {
    rememberUser('+228 90 12 34 56', 'Chantal Amah');
    expect(getRememberedUser()).toEqual({ phone: '+22890123456', firstName: 'Chantal' });
    expect(localStorage.getItem('nuse:device:lastUser')).not.toMatch(/pin/i);
  });

  it('ignores an empty or broken value', () => {
    rememberUser('', 'X');
    expect(getRememberedUser()).toBeNull();
    localStorage.setItem('nuse:device:lastUser', '{oops');
    expect(getRememberedUser()).toBeNull();
  });

  it('shows the number masked', () => {
    expect(maskPhone('+22890123456')).toBe('+228 •• •• 34 56');
  });

  it('can be forgotten', () => {
    rememberUser('+22890123456', 'Chantal');
    forgetRememberedUser();
    expect(getRememberedUser()).toBeNull();
  });
});

describe('sign-in screen', () => {
  beforeEach(() => { localStorage.clear(); localStorage.setItem('nuse_lang', 'fr'); invoke.mockReset(); });

  it('never asks for the language at sign-in', () => {
    show();
    expect(screen.queryByText('English')).toBeNull();
    expect(screen.queryByText('Français')).toBeNull();
  });

  it('first time on this phone: asks for the number and the PIN', () => {
    show();
    expect(document.querySelector('input[type="tel"]')).not.toBeNull();
    expect(screen.getByText('Bon retour !')).toBeTruthy();
  });

  it('known phone: greets her by name and asks only for the PIN', async () => {
    rememberUser('+22890123456', 'Chantal Amah');
    show();
    expect(screen.getByText('Bon retour, Chantal !')).toBeTruthy();
    expect(screen.getByText('+228 •• •• 34 56')).toBeTruthy();
    expect(document.querySelector('input[type="tel"]')).toBeNull();

    invoke.mockResolvedValue({ data: { error: 'invalid_credentials', attempts_left: 4 }, error: null });
    fireEvent.change(screen.getByLabelText('Entrez votre code PIN à 4 chiffres'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connexion' }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith('login-with-pin', { body: { phone: '+22890123456', pin: '1234' } }));
  });

  it('"Not you?" goes back to the full form and forgets the number', () => {
    rememberUser('+22890123456', 'Chantal');
    show();
    fireEvent.click(screen.getByText(/Ce n'est pas vous/));
    expect(document.querySelector('input[type="tel"]')).not.toBeNull();
    expect(getRememberedUser()).toBeNull();
  });
});
