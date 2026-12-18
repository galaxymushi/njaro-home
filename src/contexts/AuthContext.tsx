import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import supabase from '../lib/supabase';
import type { Session, User } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  group_id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'admin' | 'leader' | 'treasurer' | 'secretary' | 'member';
  membership_no: string;
  photo_url: string | null;
  occupation: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  address: string | null;
  joined_at: string;
  status: string;
  language: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({ user: null, session: null, profile: null, loading: true, refreshProfile: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const loadedForRef = useRef<string | null>(null);

  const loadProfile = async (u: User | null) => {
    if (u && loadedForRef.current === u.id) return;
    if (!u) { loadedForRef.current = null; setProfile(null); return; }
    loadedForRef.current = u.id;
    try {
      const res = await fetch(`/api/members?id=${u.id}`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setProfile(data[0]);
      } else {
        const newProfile = {
          id: u.id,
          group_id: '11111111-1111-1111-1111-111111111111',
          full_name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'New Member',
          email: u.email,
          role: 'member',
          membership_no: `NJH-${Math.floor(1000 + Math.random() * 9000)}`,
          status: 'active',
          joined_at: new Date().toISOString(),
        };
        const createRes = await fetch('/api/members', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newProfile),
        });
        const created = await createRes.json();
        setProfile(created);
      }
    } catch (e) {
      console.error('Profile load error', e);
    }
  };

  const refreshProfile = async () => { loadedForRef.current = null; await loadProfile(user); };

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      await loadProfile(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      await loadProfile(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
