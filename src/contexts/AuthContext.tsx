import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, Employer, TeenProfile, UserType } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';

type AuthContextType = {
  user: User | null;
  userType: UserType;
  employer: Employer | null;
  teenProfile: TeenProfile | null;
  loading: boolean;
  isAdmin: boolean;
  signUpEmployer: (email: string, password: string, companyName: string, phone: string) => Promise<{ error: Error | null }>;
  signUpTeen: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userType, setUserType] = useState<UserType>(null);
  const [employer, setEmployer] = useState<Employer | null>(null);
  const [teenProfile, setTeenProfile] = useState<TeenProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchUserProfile(session.user.id);
        } else {
          setEmployer(null);
          setTeenProfile(null);
          setUserType(null);
          setLoading(false);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchUserProfile(userId: string) {
    const { data: adminData } = await supabase
      .from('admin_users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (adminData) {
      setIsAdmin(true);
      setUserType('admin');
      setEmployer(null);
      setTeenProfile(null);
      setLoading(false);
      return;
    }

    setIsAdmin(false);

    const { data: employerData } = await supabase
      .from('employers')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (employerData) {
      setEmployer(employerData);
      setUserType('employer');
      setTeenProfile(null);
      setLoading(false);
      return;
    }

    const { data: teenData } = await supabase
      .from('teen_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (teenData) {
      setTeenProfile(teenData);
      setUserType('teen');
      setEmployer(null);
      setLoading(false);
      return;
    }

    setLoading(false);
  }

  async function refreshProfile() {
    if (user) {
      await fetchUserProfile(user.id);
    }
  }

  async function signUpEmployer(email: string, password: string, companyName: string, phone: string) {
    try {
      const { data: existingEmployer } = await supabase
        .from('employers')
        .select('email')
        .eq('email', email)
        .maybeSingle();

      if (existingEmployer) {
        throw new Error('This email is already registered. Please sign in instead.');
      }

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Failed to create account');

      const { error: profileError } = await supabase
        .from('employers')
        .insert({
          id: authData.user.id,
          email,
          company_name: companyName,
          contact_phone: phone,
        });

      if (profileError) throw profileError;

      await fetchUserProfile(authData.user.id);

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  }

  async function signUpTeen(email: string, password: string, fullName: string) {
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Failed to create account');

      const { error: profileError } = await supabase
        .from('teen_profiles')
        .insert({
          id: authData.user.id,
          full_name: fullName,
        });

      if (profileError) throw profileError;

      await fetchUserProfile(authData.user.id);

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  }

  async function signIn(email: string, password: string) {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setEmployer(null);
    setTeenProfile(null);
    setUserType(null);
    setIsAdmin(false);
  }

  return (
    <AuthContext.Provider value={{ user, userType, employer, teenProfile, loading, isAdmin, signUpEmployer, signUpTeen, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
