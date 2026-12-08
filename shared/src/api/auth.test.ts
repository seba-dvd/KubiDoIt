import { describe, expect, it } from 'vitest';

import { requestPasswordReset, updatePassword } from './auth';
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
