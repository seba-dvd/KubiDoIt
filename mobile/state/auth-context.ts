import type { Session } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';

export interface AuthContextValue {
  /** The signed-in user's session, or `null` (signed out, and always in demo mode). */
  session: Session | null;
  /** `true` until Supabase has restored the saved session on app start. */
  loading: boolean;
  /** No Supabase configuration (mobile/.env is missing): no accounts, the app runs on local mock data. */
  isDemo: boolean;
  /** Signed in through the link of a reset email: the app shows „Parolă nouă” first (#101). */
  passwordRecovery: boolean;
  /** Called after the new password is saved. */
  finishPasswordRecovery: () => void;
  /** Why an email link could not be used (expired, already used), until a screen shows it. */
  linkError: string | null;
  clearLinkError: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth() must be used inside <AuthProvider>');
  return value;
}
