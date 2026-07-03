import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

interface Profile {
  id: string;
  name: string;
  phone: string;
  business_types: string[] | null;
  work_location: string | null;
  onboarding_complete: boolean;
  language: string;
  created_at: string;
  must_change_pin?: boolean;
  mfi_id?: string | null;
  tier?: 'free' | 'pro';
}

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
    setProfile(data as any);
    return data;
  };


  const checkAdmin = async (userId: string) => {
    const [adminRes, superRes, mfiSeatRes] = await Promise.all([
      supabase.rpc('has_role', { _user_id: userId, _role: 'admin' }),
      supabase.rpc('has_role', { _user_id: userId, _role: 'super_admin' as any }),
      supabase.from('mfi_staff_orgs' as any).select('org_id').eq('user_id', userId).maybeSingle(),
    ]);
    const superAdmin = !!superRes.data;
    setIsSuperAdmin(superAdmin);
    setIsAdmin(!!adminRes.data || superAdmin);
    const seat = (mfiSeatRes as any).data;
    setIsMfiStaff(!!seat);
    setMfiOrgId(seat?.org_id ?? null);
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
        if (session?.user) {
          setLoading(true);
          setTimeout(() => {
            Promise.all([
              fetchProfile(session.user.id),
              checkAdmin(session.user.id),
            ]).finally(() => setLoading(false));
          }, 0);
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
      if (session?.user) {
        fetchProfile(session.user.id).then(() =>
          checkAdmin(session.user.id).then(() => setLoading(false))
        );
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
