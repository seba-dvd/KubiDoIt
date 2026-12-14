import { describe, expect, it } from 'vitest';

import {
  requestPasswordReset,
  resendConfirmationEmail,
  signUpWithEmail,
  updatePassword,
} from './auth';
import { fakeClient } from './fake-client';

const REDIRECT = 'https://kubidoit.example/parola-noua';

describe('requestPasswordReset', () => {
  it('sends the trimmed email with the page the link opens', async () => {
    const { client, calls } = fakeClient({ data: {}, error: null });
    await requestPasswordReset(client, '  ana@exemplu.ro ', REDIRECT);
    expect(calls).toEqual([
      ['auth.resetPasswordForEmail', ['ana@exemplu.ro', { redirectTo: REDIRECT }]],
    ]);
  });

  it('throws a real error (no connection, too many requests)', async () => {
    const error = { code: 'over_email_send_rate_limit', message: 'x', status: 429 };
    const { client } = fakeClient({ data: null, error });
    await expect(requestPasswordReset(client, 'ana@exemplu.ro', REDIRECT)).rejects.toBe(error);
  });
});

describe('updatePassword', () => {
  it('saves the new password of the signed-in user', async () => {
    const { client, calls } = fakeClient({ data: { user: {} }, error: null });
    await updatePassword(client, 'Parola12');
    expect(calls).toEqual([['auth.updateUser', [{ password: 'Parola12' }]]]);
  });

  it('throws when the server refuses it (weak or same password)', async () => {
    const error = { code: 'same_password', message: 'x', status: 422 };
    const { client } = fakeClient({ data: null, error });
    await expect(updatePassword(client, 'Parola12')).rejects.toBe(error);
  });
});

const HOME = 'https://kubidoit.example/';

describe('signUpWithEmail', () => {
  const credentials = { email: 'ana@exemplu.ro', password: 'Parola12' };

  it('sends where the confirmation link leads', async () => {
    const { client, calls } = fakeClient({ data: { session: null, user: {} }, error: null });
    await signUpWithEmail(client, credentials, HOME);
    expect(calls).toEqual([
      ['auth.signUp', [{ ...credentials, options: { emailRedirectTo: HOME } }]],
    ]);
  });

  it('needs confirmation when no session comes back', async () => {
    const { client } = fakeClient({ data: { session: null, user: {} }, error: null });
    await expect(signUpWithEmail(client, credentials, HOME)).resolves.toEqual({
      needsConfirmation: true,
    });
  });

  it('is signed in right away when confirmation is off', async () => {
    const { client } = fakeClient({ data: { session: {}, user: {} }, error: null });
    await expect(signUpWithEmail(client, credentials, HOME)).resolves.toEqual({
      needsConfirmation: false,
    });
  });

  it('throws the server error (weak password, existing account)', async () => {
    const error = { code: 'weak_password', message: 'x', status: 422 };
    const { client } = fakeClient({ data: null, error });
    await expect(signUpWithEmail(client, credentials, HOME)).rejects.toBe(error);
  });
});

describe('resendConfirmationEmail', () => {
  it('resends the sign-up email to the trimmed address', async () => {
    const { client, calls } = fakeClient({ data: {}, error: null });
    await resendConfirmationEmail(client, ' ana@exemplu.ro ', HOME);
    expect(calls).toEqual([
      [
        'auth.resend',
        [{ type: 'signup', email: 'ana@exemplu.ro', options: { emailRedirectTo: HOME } }],
      ],
    ]);
  });

  it('throws when Supabase limits the frequency', async () => {
    const error = { code: 'over_email_send_rate_limit', message: 'x', status: 429 };
    const { client } = fakeClient({ data: null, error });
    await expect(resendConfirmationEmail(client, 'ana@exemplu.ro', HOME)).rejects.toBe(error);
  });
});
