import { describeAuthError } from '@kubidoit/shared';
import { PASSWORD_RESET_PATH } from '@kubidoit/shared';
import { useState } from 'react';
import { Link } from 'react-router';

import { AccountIcon, DatabaseIcon, InfoIcon } from '../components/icons';
import { supabase } from '../lib/supabase';
import { useAuth } from '../state/auth-context';

/** „Cont”: the same rows as the Profile tab on mobile, plus „Deconectare” when signed in. */
export function AccountPage() {
  const { session, isDemo } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  async function handleSignOut() {
    if (!supabase) return;
    setSigningOut(true);
    setError('');
    const { error: signOutError } = await supabase.auth.signOut();
    // Success: the session becomes null and the protected pages lead to /login.
    if (signOutError) {
      setError(describeAuthError(signOutError).message);
      setSigningOut(false);
    }
  }

  return (
    <section className="page stack">
      <h1>Cont</h1>
      {isDemo && (
        <p className="muted">
          Aplicația rulează în modul demo, cu date locale. Conturile funcționează după configurarea
          Supabase.
        </p>
      )}
      <ul className="info-list">
        {session?.user.email && (
          <li>
            <AccountIcon />
            <div>
              <span className="info-list__title">Conectat ca</span>
              <span className="info-list__value">{session.user.email}</span>
            </div>
          </li>
        )}
        <li>
          <DatabaseIcon />
          <div>
            <span className="info-list__title">Supabase</span>
            <span className="info-list__value">
              {isDemo ? 'Neconfigurat (lipsește web/.env)' : 'Configurat'}
            </span>
          </div>
        </li>
        <li>
          <InfoIcon />
          <div>
            <span className="info-list__title">Versiune</span>
            <span className="info-list__value">{__APP_VERSION__}</span>
          </div>
        </li>
      </ul>
      {session && (
        <Link to={`/${PASSWORD_RESET_PATH}`} className="btn btn--block">
          Schimbă parola
        </Link>
      )}
      {session && (
        <button
          type="button"
          className="btn btn--block account__sign-out"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          Deconectare
        </button>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
