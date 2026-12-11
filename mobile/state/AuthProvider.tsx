import { describeAuthError, parseAuthRedirect } from '@kubidoit/shared';
import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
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
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    // Called once with the saved session (or null), then at every sign-in, sign-out and token refresh.
    const { data } = client.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      setLoading(false);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (event === 'SIGNED_OUT') setPasswordRecovery(false);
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

  // Links from the confirmation and reset emails open the app (kubidoit://…, exp://… in Expo Go)
  // with the session in the address. The client does not read it itself (detectSessionInUrl: false).
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    async function handleUrl(url: string | null) {
      const redirect = url ? parseAuthRedirect(url) : null;
      if (!redirect) return;
      if (redirect.kind === 'error') {
        setLinkError(redirect.message);
        return;
      }
      const { error } =
        redirect.kind === 'session'
          ? await client.auth.setSession({
              access_token: redirect.accessToken,
              refresh_token: redirect.refreshToken,
            })
          : await client.auth.exchangeCodeForSession(redirect.code);
      if (error) {
        setLinkError(describeAuthError(error).message);
      } else if (redirect.kind === 'session' && redirect.type === 'recovery') {
        setPasswordRecovery(true);
      }
    }

    // The link that started the app, then the ones that arrive while it is open.
    void Linking.getInitialURL().then(handleUrl);
    const subscription = Linking.addEventListener('url', ({ url }) => {
      void handleUrl(url);
    });
    return () => subscription.remove();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      isDemo: !isSupabaseConfigured,
      passwordRecovery,
      finishPasswordRecovery: () => setPasswordRecovery(false),
      linkError,
      clearLinkError: () => setLinkError(null),
    }),
    [session, loading, passwordRecovery, linkError],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
