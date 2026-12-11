import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { setQueueOwner } from '@/lib/offlineQueue';
import { readAccount, saveAccount } from '@/lib/accountCache';
import type { User, Session } from '@supabase/supabase-js';
import type { Tables } from '@/integrations/supabase/types';

type Profile = Tables<'profiles'>;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isMfiStaff: boolean;
  isPro: boolean;
  mfiOrgId: string | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  profile: null,
  isAdmin: false,
  isSuperAdmin: false,
  isMfiStaff: false,
  isPro: false,
  mfiOrgId: null,
  loading: true,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isMfiStaff, setIsMfiStaff] = useState(false);
  const [mfiOrgId, setMfiOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isPro = profile?.tier === 'pro';

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    // If the user's profile was deleted by an admin, treat account as revoked.
    if (!data && !error) {
      await supabase.auth.signOut();
      setProfile(null);
      return null;
    }
    // No network (or a passing error): keep what this phone already knows,
    // instead of forgetting her name and settings.
    if (error) return readAccount(userId)?.profile ?? null;
    setProfile(data);
    saveAccount(userId, { profile: data });
    return data;
  };


  const checkAdmin = async (userId: string) => {
    const [adminRes, superRes, mfiSeatRes] = await Promise.all([
      supabase.rpc('has_role', { _user_id: userId, _role: 'admin' }),
      supabase.rpc('has_role', { _user_id: userId, _role: 'super_admin' }),
      supabase.from('mfi_staff_orgs').select('org_id').eq('user_id', userId).maybeSingle(),
    ]);
    // Offline: keep the roles we knew rather than treating everyone as a borrower.
    if (adminRes.error || superRes.error || mfiSeatRes.error) return;
    const superAdmin = !!superRes.data;
    const roles = {
      isSuperAdmin: superAdmin,
      isAdmin: !!adminRes.data || superAdmin,
      isMfiStaff: !!mfiSeatRes.data,
      mfiOrgId: mfiSeatRes.data?.org_id ?? null,
    };
    setIsSuperAdmin(roles.isSuperAdmin);
    setIsAdmin(roles.isAdmin);
    setIsMfiStaff(roles.isMfiStaff);
    setMfiOrgId(roles.mfiOrgId);
    saveAccount(userId, roles);
  };

  // Show what this phone knows about her at once; returns false if nothing.
  const restoreAccount = (userId: string) => {
    const cached = readAccount(userId);
    if (!cached) return false;
    setProfile(cached.profile);
    setIsAdmin(cached.isAdmin);
    setIsSuperAdmin(cached.isSuperAdmin);
    setIsMfiStaff(cached.isMfiStaff);
    setMfiOrgId(cached.mfiOrgId);
    return true;
  };

  const loadAccount = (userId: string) => {
    // With a saved copy the app opens immediately and refreshes behind the scenes.
    if (restoreAccount(userId)) setLoading(false);
    else setLoading(true);
    return Promise.all([fetchProfile(userId), checkAdmin(userId)])
      .catch(() => { /* offline: keep the saved copy */ })
      .finally(() => setLoading(false));
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
      await checkAdmin(user.id);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setQueueOwner(session?.user?.id ?? null);
        if (session?.user) {
          const id = session.user.id;
          setTimeout(() => { loadAccount(id); }, 0);
        } else {
          setProfile(null);
          setIsAdmin(false);
          setIsSuperAdmin(false);
          setIsMfiStaff(false);
          setMfiOrgId(null);
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setQueueOwner(session?.user?.id ?? null);
      if (session?.user) {
        loadAccount(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, profile, isAdmin, isSuperAdmin, isMfiStaff, isPro, mfiOrgId, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
