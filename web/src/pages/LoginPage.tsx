import {
  describeAuthError,
  validateCredentials,
  type AuthMode,
  type CredentialsErrors,
  type CredentialsInput,
} from '@kubidoit/shared';
import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';

import { PasswordInput } from '../components/PasswordInput';
import { supabase } from '../lib/supabase';
import { useAuth } from '../state/auth-context';

/**
 * Texts of the two forms. The page follows the mobile login wireframe
 * (docs/wireframes/mobile/01 - Login.png): title, tagline, fields, full-width button.
 */
const TEXTS: Record<
  AuthMode,
  { title: string; tagline: string; submit: string; question: string; switchTo: string }
> = {
  login: {
    title: 'Autentificare',
    tagline: 'Activitățile tale, pas cu pas.',
    submit: 'Autentificare',
    question: 'Nu ai cont?',
    switchTo: 'Înregistrare',
  },
  register: {
    title: 'Înregistrare',
    tagline: 'Creează un cont. Fă loc progresului.',
    submit: 'Creează cont',
    question: 'Ai deja cont?',
    switchTo: 'Autentificare',
  },
};

const FIELDS: (keyof CredentialsInput)[] = ['email', 'password', 'confirmPassword'];

type FormErrors = CredentialsErrors & { form?: string };

export function LoginPage() {
  const { session, loading, isDemo } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  // While the saved session is being restored, show nothing instead of a form that disappears.
  if (loading) return null;
  // Already signed in, or just signed in / registered: straight to the task list.
  if (session) return <Navigate to="/tasks" replace />;

  const texts = TEXTS[mode];

  function switchMode() {
    setMode(mode === 'login' ? 'register' : 'login');
    setConfirmPassword('');
    setErrors({});
    setNotice('');
  }

  /** The field with an error gets the focus, so its message is read right away. */
  function focusField(field: keyof CredentialsInput) {
    const refs = { email: emailRef, password: passwordRef, confirmPassword: confirmPasswordRef };
    refs[field].current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;

    const result = validateCredentials({ email, password, confirmPassword }, mode);
    if (!result.ok) {
      setErrors(result.errors);
      const first = FIELDS.find((field) => result.errors[field]);
      if (first) focusField(first);
      return;
    }

    setErrors({});
    setNotice('');
    setSubmitting(true);
    const { data, error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword(result.value)
        : await supabase.auth.signUp(result.value);
    setSubmitting(false);

    if (error) {
      const { field, message } = describeAuthError(error);
      setErrors({ [field]: message });
      if (field !== 'form') focusField(field);
      return;
    }
    // Success: onAuthStateChange (AuthProvider) saves the session and this page goes to /tasks.
    // Only if email confirmation is turned on in Supabase does sign-up return no session yet.
    if (!data.session) {
      setNotice('Contul a fost creat. Deschide linkul din emailul primit, apoi autentifică-te.');
    }
  }

  return (
    <main className="auth">
      <div className="auth__panel">
        <header>
          <h1 className="auth__brand">KubiDoIt</h1>
          <p className="auth__tagline">{texts.tagline}</p>
        </header>

        {isDemo && (
          <p className="auth__note">
            Supabase nu este configurat (lipsește <code>web/.env</code>), așa că autentificarea nu
            este disponibilă.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate aria-label={texts.title}>
          <fieldset className="auth__fields" disabled={isDemo}>
            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                ref={emailRef}
                id="auth-email"
                className="input"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Introdu emailul"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
              />
              {errors.email && (
                <span id="auth-email-error" className="field-error">
                  {errors.email}
                </span>
              )}
            </div>
            <PasswordInput
              id="auth-password"
              label="Parolă"
              value={password}
              onChange={setPassword}
              placeholder="Introdu parola"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              error={errors.password}
              inputRef={passwordRef}
            />
            {mode === 'register' && (
              <PasswordInput
                id="auth-confirm-password"
                label="Confirmă parola"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Reintrodu parola"
                autoComplete="new-password"
                error={errors.confirmPassword}
                inputRef={confirmPasswordRef}
              />
            )}
            {errors.form && (
              <p className="field-error" role="alert">
                {errors.form}
              </p>
            )}
            {notice && (
              <p className="auth__notice" role="status">
                {notice}
              </p>
            )}
            <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
              {texts.submit}
            </button>
            <p className="auth__switch">
              {texts.question}{' '}
              <button type="button" className="link-button" onClick={switchMode}>
                {texts.switchTo}
              </button>
            </p>
          </fieldset>
        </form>

        {/* Only without Supabase: the app then runs on local mock data, without an account. */}
        {isDemo && (
          <Link to="/tasks" className="auth__demo">
            Continuă în modul demo
          </Link>
        )}
      </div>
    </main>
  );
}
