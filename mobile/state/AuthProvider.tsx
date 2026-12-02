import type { Session } from '@supabase/supabase-js';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { AuthContext, type AuthContextValue } from './auth-context';

/**
 * Keeps the Supabase session in React state for the whole app.
 * Supabase saves the session in expo-sqlite's localStorage, so it survives app restarts.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    // Called once with the saved session (or null), then at every sign-in, sign-out and token refresh.
    const { data } = client.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    // Refresh the session automatically only while the app is in the foreground (Supabase Expo guide).
    void client.auth.startAutoRefresh();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void client.auth.startAutoRefresh();
      } else {
        void client.auth.stopAutoRefresh();
      }
    });

    return () => {
      subscription.remove();
      void client.auth.stopAutoRefresh();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, loading, isDemo: !isSupabaseConfigured }),
    [session, loading],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
