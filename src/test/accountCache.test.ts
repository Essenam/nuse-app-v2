// Offline start: the app keeps her name and screens from a copy on the phone,
// and that copy goes away at sign-out like the rest of her data.
import { beforeEach, describe, expect, it } from 'vitest';
import { forgetAccounts, readAccount, saveAccount } from '@/lib/accountCache';
import { forgetAccountData } from '@/lib/deviceData';

const A = '00000000-0000-0000-0000-00000000000a';
const profile = { id: A, name: 'Chantal Amah', phone: '+22890123456' } as never;

describe('account copy on the phone', () => {
  beforeEach(() => localStorage.clear());

  it('keeps her profile and roles', () => {
    saveAccount(A, { profile });
    saveAccount(A, { isMfiStaff: false, isAdmin: false });
    expect(readAccount(A)?.profile).toEqual(profile);
  });

  it('never returns a copy that belongs to someone else', () => {
    saveAccount(A, { profile });
    localStorage.setItem('nuse:account:B', localStorage.getItem('nuse:account:' + A)!);
    expect(readAccount('B')).toBeNull();
  });

  it('does not store roles without a profile', () => {
    saveAccount(A, { isAdmin: true });
    expect(readAccount(A)).toBeNull();
  });

  it('is removed at sign-out', async () => {
    saveAccount(A, { profile });
    localStorage.setItem('nuse:device:lastUser', '{"phone":"+22890123456","firstName":"Chantal"}');
    await forgetAccountData();
    expect(readAccount(A)).toBeNull();
    // Who used the phone is kept, so next time she only types her PIN.
    expect(localStorage.getItem('nuse:device:lastUser')).not.toBeNull();
  });

  it('forgetAccounts removes only account copies', () => {
    saveAccount(A, { profile });
    localStorage.setItem('nuse_lang', 'fr');
    forgetAccounts();
    expect(readAccount(A)).toBeNull();
    expect(localStorage.getItem('nuse_lang')).toBe('fr');
  });
});
