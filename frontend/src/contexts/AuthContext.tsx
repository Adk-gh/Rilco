import { createContext, useContext, useEffect, useState } from 'react';
import authService from '../services/auth.service';
import type { AuthUser, AuthSession } from '../types/auth.types';
import type { User, Session } from '@supabase/supabase-js';

interface AuthContextValue {
  user: AuthUser | null;
  session: AuthSession | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ user: AuthUser; session: AuthSession }>;
  register: (userData: { email: string; password: string; [key: string]: unknown }) => Promise<{ user: AuthUser; session: AuthSession }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

function mapUser(supabaseUser: User): AuthUser {
  return {
    id: supabaseUser.id,
    email: supabaseUser.email || '',
    user_metadata: supabaseUser.user_metadata as AuthUser['user_metadata'],
    created_at: supabaseUser.created_at || '',
  };
}

function mapSession(supabaseSession: Session): AuthSession {
  return {
    access_token: supabaseSession.access_token,
    refresh_token: supabaseSession.refresh_token,
    expires_at: supabaseSession.expires_at ?? undefined,
    user: mapUser(supabaseSession.user),
  };
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    const initAuth = async () => {
      try {
        const currentSession = await authService.getSession();
        if (currentSession) {
          setSession(mapSession(currentSession));
          const currentUser = await authService.getCurrentUser();
          if (currentUser) setUser(mapUser(currentUser));
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Listen for auth changes
    const { data: { subscription } } = authService.onAuthChange(async (_event, session) => {
      if (session) {
        setSession(mapSession(session));
        setUser(mapUser(session.user));
      } else {
        setSession(null);
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authService.login(email, password);
    const mappedUser = mapUser(data.user);
    const mappedSession = mapSession(data.session);
    setUser(mappedUser);
    setSession(mappedSession);
    return { user: mappedUser, session: mappedSession };
  };

  const register = async (userData: { email: string; password: string; [key: string]: unknown }) => {
    const data = await authService.register(userData);
    if (data.session) {
      setUser(mapUser(data.user));
      setSession(mapSession(data.session));
    }
    return {
      user: data.user ? mapUser(data.user) : { id: '', email: '', user_metadata: {}, created_at: '' },
      session: data.session ? mapSession(data.session) : null as any
    };
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setSession(null);
  };

  const value = {
    user,
    session,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;