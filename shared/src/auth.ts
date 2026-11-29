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

/** Supabase Auth's default minimum; the server checks it as well. */
export const PASSWORD_MIN_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVALID_EMAIL = 'Introdu un email valid, de forma nume@exemplu.ro.';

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
  if (!email) {
    errors.email = 'Emailul este obligatoriu.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = INVALID_EMAIL;
  }

  if (!input.password) {
    errors.password = 'Parola este obligatorie.';
  } else if (mode === 'register' && input.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Parola trebuie să aibă cel puțin ${PASSWORD_MIN_LENGTH} caractere.`;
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
        message: 'Parola nu este destul de sigură. Alege una mai lungă, cu litere și cifre.',
      };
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
