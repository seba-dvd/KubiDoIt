import type { Session } from '@supabase/supabase-js';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { AuthContext, type AuthContextValue } from './auth-context';

/**
 * Keeps the Supabase session in React state for the whole app.
 * Supabase saves the session in localStorage, so it survives a page reload.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    // Called once with the saved session (or null), then at every sign-in, sign-out and token refresh.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, loading, isDemo: !isSupabaseConfigured }),
    [session, loading],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
