import {
  describeAuthError,
  PASSWORD_RESET_PATH,
  PASSWORD_RESET_SENT,
  requestPasswordReset,
  validateEmail,
} from '@kubidoit/shared';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';

import { authRedirectUrl } from '../lib/auth-redirect';
import { supabase } from '../lib/supabase';
import { useAuth } from '../state/auth-context';

/** „Am uitat parola” (#101): sends the email with the link to the „Parolă nouă” page. */
export function ForgotPasswordPage() {
  const { isDemo } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;

    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      emailRef.current?.focus();
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await requestPasswordReset(supabase, email, authRedirectUrl(PASSWORD_RESET_PATH));
      // The same answer whether the address has an account or not.
      setSent(true);
    } catch (resetError) {
      setError(describeAuthError(resetError as { message: string }).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth">
      <div className="auth__panel">
        <header>
          <h1 className="auth__brand">Am uitat parola</h1>
          <p className="auth__tagline">
            Scrie emailul contului și îți trimitem un link pentru o parolă nouă.
          </p>
        </header>

        {sent ? (
          <p className="auth__notice" role="status">
            {PASSWORD_RESET_SENT}
          </p>
        ) : (
          <form onSubmit={handleSubmit} noValidate aria-label="Am uitat parola">
            <fieldset className="auth__fields" disabled={isDemo}>
              <div className="field">
                <label htmlFor="reset-email">Email</label>
                <input
                  ref={emailRef}
                  id="reset-email"
                  className="input"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Introdu emailul"
                  autoComplete="email"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'reset-email-error' : undefined}
                />
                {error && (
                  <span id="reset-email-error" className="field-error" role="alert">
                    {error}
                  </span>
                )}
              </div>
              <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
                Trimite linkul
              </button>
            </fieldset>
          </form>
        )}

        <Link to="/login" className="auth__demo">
          Înapoi la autentificare
        </Link>
      </div>
    </main>
  );
}
