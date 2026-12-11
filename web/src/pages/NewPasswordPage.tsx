import {
  describeAuthError,
  updatePassword,
  validateNewPassword,
  type CredentialsErrors,
} from '@kubidoit/shared';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';

import { PasswordInput } from '../components/PasswordInput';
import { PasswordRules } from '../components/PasswordRules';
import { clearAuthLinkError, getAuthLinkError } from '../lib/auth-redirect';
import { supabase } from '../lib/supabase';
import { useAuth } from '../state/auth-context';

type FormErrors = Pick<CredentialsErrors, 'password' | 'confirmPassword'> & { form?: string };

/**
 * „Parolă nouă” (#101). The link from the reset email opens this page; the Supabase client
 * reads the tokens from the address and signs the user in (event PASSWORD_RECOVERY).
 * A signed-in user can also open it from „Cont” to change the password.
 */
export function NewPasswordPage() {
  const { session, loading } = useAuth();
  const [linkError] = useState(getAuthLinkError);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  useEffect(clearAuthLinkError, []);

  if (loading) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;

    const result = validateNewPassword(password, confirmPassword);
    if (!result.ok) {
      setErrors(result.errors);
      (result.errors.password ? passwordRef : confirmPasswordRef).current?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await updatePassword(supabase, result.password);
      setDone(true);
    } catch (error) {
      const { field, message } = describeAuthError(error as { message: string });
      setErrors(field === 'password' ? { password: message } : { form: message });
      if (field === 'password') passwordRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  let content;
  if (done) {
    content = (
      <>
        <p className="auth__notice" role="status">
          Parola a fost schimbată. Vei primi și un email care confirmă schimbarea.
        </p>
        <Link to="/tasks" className="btn btn--primary btn--block">
          Mergi la activități
        </Link>
      </>
    );
  } else if (!session) {
    content = (
      <>
        <p className="field-error" role="alert">
          {linkError ?? 'Deschide linkul din emailul „Parolă nouă”. Dacă a expirat, cere unul nou.'}
        </p>
        <Link to="/am-uitat-parola" className="btn btn--primary btn--block">
          Cere un link nou
        </Link>
      </>
    );
  } else {
    content = (
      <form onSubmit={handleSubmit} noValidate aria-label="Parolă nouă">
        <div className="auth__fields">
          <PasswordInput
            id="new-password"
            label="Parola nouă"
            value={password}
            onChange={setPassword}
            placeholder="Introdu parola nouă"
            autoComplete="new-password"
            error={errors.password}
            inputRef={passwordRef}
          />
          <PasswordRules id="new-password-rules" password={password} />
          <PasswordInput
            id="new-password-confirm"
            label="Confirmă parola"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Reintrodu parola nouă"
            autoComplete="new-password"
            error={errors.confirmPassword}
            inputRef={confirmPasswordRef}
          />
          {errors.form && (
            <p className="field-error" role="alert">
              {errors.form}
            </p>
          )}
          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            Salvează parola
          </button>
        </div>
      </form>
    );
  }

  return (
    <main className="auth">
      <div className="auth__panel">
        <header>
          <h1 className="auth__brand">Parolă nouă</h1>
          {session?.user.email && !done && (
            <p className="auth__tagline">Pentru contul {session.user.email}</p>
          )}
        </header>
        {content}
      </div>
    </main>
  );
}
