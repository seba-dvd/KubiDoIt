import type { KubiClient } from './tasks';

/**
 * Where the reset link from the email opens the app: the web page
 * (e.g. `${location.origin}/parola-noua`) or the mobile deep link (`kubidoit://parola-noua`).
 * Each URL must be listed in Supabase → Authentication → URL Configuration → Redirect URLs.
 */
export const PASSWORD_RESET_PATH = 'parola-noua';

/**
 * Sends the „parolă nouă” email (#101). Supabase answers the same way whether the
 * address has an account or not, so the app shows PASSWORD_RESET_SENT in both cases.
 * Throws only real errors (no connection, too many requests).
 */
export async function requestPasswordReset(
  client: KubiClient,
  email: string,
  redirectTo: string,
): Promise<void> {
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) throw error;
}

/**
 * Saves the new password of the signed-in user: after the reset link
 * (event PASSWORD_RECOVERY), or from the account page. Validate it first with
 * validateNewPassword(); the server checks the same rules (#100).
 */
export async function updatePassword(client: KubiClient, password: string): Promise<void> {
  const { error } = await client.auth.updateUser({ password });
  if (error) throw error;
}

/** Result of sign-up: without a session the account waits for the confirmation email (#99). */
export interface SignUpResult {
  needsConfirmation: boolean;
}

/**
 * Creates an account. With „Confirm email” on in Supabase, no session comes back: the user
 * must open the link from the email, which leads to `emailRedirectTo`
 * (the web app's address or the mobile deep link).
 */
export async function signUpWithEmail(
  client: KubiClient,
  credentials: { email: string; password: string },
  emailRedirectTo: string,
): Promise<SignUpResult> {
  const { data, error } = await client.auth.signUp({
    ...credentials,
    options: { emailRedirectTo },
  });
  if (error) throw error;
  return { needsConfirmation: !data.session };
}

/**
 * Sends the confirmation email again („Retrimite emailul”). Supabase limits how often
 * (`over_email_send_rate_limit`); describeAuthError() turns that into a Romanian message.
 */
export async function resendConfirmationEmail(
  client: KubiClient,
  email: string,
  emailRedirectTo: string,
): Promise<void> {
  const { error } = await client.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo },
  });
  if (error) throw error;
}
