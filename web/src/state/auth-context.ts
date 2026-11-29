import type { Session } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';

export interface AuthContextValue {
  /** The signed-in user's session, or `null` (signed out, and always in demo mode). */
  session: Session | null;
  /** `true` until Supabase has restored the saved session after a page load. */
  loading: boolean;
  /** No Supabase configuration (web/.env is missing): no accounts, the app runs on local mock data. */
  isDemo: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth() must be used inside <AuthProvider>');
  return value;
}
