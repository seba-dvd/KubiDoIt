/** Which form the login screen shows (R5). */
export type AuthMode = 'login' | 'register';

/** What the user types on the login / register screen. */
export interface CredentialsInput {
  email: string;
  password: string;
  /** Only on the register form. */
  confirmPassword?: string;
}

export type CredentialsErrors = Partial<Record<keyof CredentialsInput, string>>;

export type CredentialsValidation =
  | { ok: true; value: { email: string; password: string } }
  | { ok: false; errors: CredentialsErrors };

/**
 * Our minimum password length (Supabase's default is 6). The same rule is set on the server
 * (dashboard + `minimum_password_length` in supabase/config.toml), which rejects weaker passwords.
 */
export const PASSWORD_MIN_LENGTH = 8;

/** One password requirement, as the register form shows it in its checklist. */
export interface PasswordRule {
  id: 'length' | 'lower' | 'upper' | 'digit';
  /** Shown under the password field, e.g. „O literă mare”. */
  label: string;
  met: boolean;
}

/**
 * Checks a new password against the server's rules (`lower_upper_letters_digits`).
 * Only ASCII letters count, like on the server: „ă” or „Ș” is not a lower / upper letter there.
 */
export function checkPasswordStrength(password: string): PasswordRule[] {
  return [
    {
      id: 'length',
      label: `Cel puțin ${PASSWORD_MIN_LENGTH} caractere`,
      met: password.length >= PASSWORD_MIN_LENGTH,
    },
    { id: 'lower', label: 'O literă mică', met: /[a-z]/.test(password) },
    { id: 'upper', label: 'O literă mare', met: /[A-Z]/.test(password) },
    { id: 'digit', label: 'O cifră', met: /[0-9]/.test(password) },
  ];
}

/** „Parola trebuie să aibă: o literă mare, o cifră.”, or `null` when every rule is met. */
function missingRulesMessage(password: string): string | null {
  const missing = checkPasswordStrength(password).filter((rule) => !rule.met);
  if (missing.length === 0) return null;
  const list = missing.map((rule) => rule.label.charAt(0).toLowerCase() + rule.label.slice(1));
  return `Parola trebuie să aibă: ${list.join(', ')}.`;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVALID_EMAIL = 'Introdu un email valid, de forma nume@exemplu.ro.';

/** The error for an email field (e.g. „Am uitat parola”), or `null` when it looks valid. */
export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Emailul este obligatoriu.';
  if (!EMAIL_PATTERN.test(trimmed)) return INVALID_EMAIL;
  return null;
}

/**
 * Validates the login / register form before it reaches Supabase.
 * On success the email is trimmed; the password is kept exactly as typed.
 */
export function validateCredentials(
  input: CredentialsInput,
  mode: AuthMode,
): CredentialsValidation {
  const errors: CredentialsErrors = {};

  const email = input.email.trim();
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!input.password) {
    errors.password = 'Parola este obligatorie.';
  } else if (mode === 'register') {
    // Old accounts keep logging in with their old passwords: the rules apply only to new ones.
    const missing = missingRulesMessage(input.password);
    if (missing) errors.password = missing;
  }

  if (mode === 'register') {
    if (!input.confirmPassword) {
      errors.confirmPassword = 'Confirmă parola.';
    } else if (input.confirmPassword !== input.password) {
      errors.confirmPassword = 'Parolele nu coincid.';
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { email, password: input.password } };
}

/**
 * Shown after „Am uitat parola”, whether the address has an account or not,
 * so the form cannot be used to find out which addresses are registered.
 */
export const PASSWORD_RESET_SENT =
  'Dacă adresa are cont, vei primi în câteva minute un email cu linkul pentru o parolă nouă.';

export type NewPasswordValidation =
  | { ok: true; password: string }
  | { ok: false; errors: Pick<CredentialsErrors, 'password' | 'confirmPassword'> };

/** Validates the „Parolă nouă” form (#101) with the same rules as registration (#100). */
export function validateNewPassword(
  password: string,
  confirmPassword: string,
): NewPasswordValidation {
  const errors: Pick<CredentialsErrors, 'password' | 'confirmPassword'> = {};

  if (!password) {
    errors.password = 'Parola este obligatorie.';
  } else {
    const missing = missingRulesMessage(password);
    if (missing) errors.password = missing;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirmă parola.';
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Parolele nu coincid.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, password };
}

/** Shown after sign-up when the account must be confirmed by email first (#99). */
export function confirmationSentMessage(email: string): string {
  return `Ți-am trimis un email de confirmare la ${email}. Deschide linkul din el ca să-ți activezi contul.`;
}

/** What an auth link from an email (confirm account, reset password) carries back to the app. */
export type AuthRedirect =
  | { kind: 'session'; accessToken: string; refreshToken: string; type: string | null }
  | { kind: 'code'; code: string }
  | { kind: 'error'; code: string | null; message: string };

/**
 * Supabase answers `otp_expired` for every link it no longer accepts: used once already, too old,
 * or replaced by a newer email (each new sign-up, resend or reset request cancels the earlier links).
 */
const EXPIRED_LINK =
  'Linkul nu mai este valid: a fost deja folosit, a expirat sau între timp ai cerut un email nou. ' +
  'Folosește linkul din cel mai nou email sau cere altul. Dacă ți-ai confirmat deja contul, te poți autentifica.';

function decodeParam(text: string): string {
  return decodeURIComponent(text.replace(/\+/g, ' '));
}

/**
 * Reads the tokens, the PKCE code or the error that Supabase Auth puts in the URL of an email
 * link: `…#access_token=…&refresh_token=…&type=recovery`, `…?code=…` or `…#error=…`.
 * Returns `null` for an ordinary link. The web client does this itself (`detectSessionInUrl`);
 * the mobile app calls it on the deep link `kubidoit://…`.
 */
export function parseAuthRedirect(url: string): AuthRedirect | null {
  const params = new Map<string, string>();
  const hashAt = url.indexOf('#');
  const beforeHash = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const queryAt = beforeHash.indexOf('?');
  const parts = [
    queryAt >= 0 ? beforeHash.slice(queryAt + 1) : '',
    hashAt >= 0 ? url.slice(hashAt + 1) : '',
  ];
  // Not URLSearchParams: React Native's version is incomplete.
  for (const part of parts) {
    for (const pair of part.split('&')) {
      const at = pair.indexOf('=');
      if (at <= 0) continue;
      try {
        params.set(decodeParam(pair.slice(0, at)), decodeParam(pair.slice(at + 1)));
      } catch {
        // A malformed %-escape: skip that pair.
      }
    }
  }

  const error = params.get('error') ?? params.get('error_code');
  if (error) {
    const code = params.get('error_code') ?? null;
    const expired = code === 'otp_expired' || code === 'flow_state_expired';
    return {
      kind: 'error',
      code,
      message: expired ? EXPIRED_LINK : 'Linkul nu a putut fi folosit. Încearcă din nou.',
    };
  }

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken) {
    return { kind: 'session', accessToken, refreshToken, type: params.get('type') ?? null };
  }

  const code = params.get('code');
  if (code) return { kind: 'code', code };
  return null;
}

/** The parts of a Supabase `AuthError` used here. */
export interface AuthErrorLike {
  name?: string;
  message: string;
  code?: string;
  status?: number;
}

export interface AuthErrorMessage {
  /** Where the message goes: under that field, or above the button (`form`). */
  field: 'email' | 'password' | 'form';
  message: string;
}

/** Turns a Supabase Auth error into a Romanian message and the field it belongs to. */
export function describeAuthError(error: AuthErrorLike): AuthErrorMessage {
  const code = error.code ?? codeFromMessage(error.message);
  switch (code) {
    case 'invalid_credentials':
      return { field: 'form', message: 'Email sau parolă greșită.' };
    case 'user_already_exists':
    case 'email_exists':
      return { field: 'email', message: 'Există deja un cont cu acest email.' };
    case 'email_address_invalid':
      return { field: 'email', message: INVALID_EMAIL };
    case 'weak_password':
      return {
        field: 'password',
        message: `Parola nu este destul de sigură: folosește cel puțin ${PASSWORD_MIN_LENGTH} caractere, cu o literă mică, o literă mare și o cifră.`,
      };
    case 'same_password':
      return { field: 'password', message: 'Parola nouă trebuie să fie diferită de cea veche.' };
    case 'email_not_confirmed':
      return { field: 'form', message: 'Confirmă-ți adresa de email, apoi încearcă din nou.' };
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return {
        field: 'form',
        message: 'Prea multe încercări. Încearcă din nou peste câteva minute.',
      };
    case 'signup_disabled':
    case 'email_provider_disabled':
      return { field: 'form', message: 'Crearea conturilor noi nu este disponibilă acum.' };
  }
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return {
      field: 'form',
      message: 'Nu ne-am putut conecta la server. Verifică internetul și încearcă din nou.',
    };
  }
  return { field: 'form', message: 'A apărut o eroare. Încearcă din nou.' };
}

/** Older Supabase Auth servers send only a message, without `code`. */
function codeFromMessage(message: string): string | undefined {
  if (message === 'Invalid login credentials') return 'invalid_credentials';
  if (message === 'User already registered') return 'user_already_exists';
  return undefined;
}
