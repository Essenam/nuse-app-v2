// Once she is signed in, remember her on this phone: next time she only types
// her PIN. (The display language stays the one chosen on this phone: accounts
// created by the team have 'en' in the database by default, so applying it
// would switch French speakers to English.)
// Only rendered in the borrower and Pro shells, never for staff accounts.
import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { rememberUser } from '@/lib/rememberedUser';

export default function RememberThisUser() {
  const { profile } = useAuth();

  useEffect(() => {
    if (profile?.phone) rememberUser(profile.phone, profile.name);
  }, [profile?.phone, profile?.name]);

  return null;
}
