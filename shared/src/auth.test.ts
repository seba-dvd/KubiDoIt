import { describe, expect, it } from 'vitest';

import { describeAuthError, PASSWORD_MIN_LENGTH, validateCredentials } from './auth';

describe('validateCredentials – login', () => {
  it('accepts an email and a password, trimming only the email', () => {
    expect(
      validateCredentials({ email: '  ana@exemplu.ro ', password: ' secret ' }, 'login'),
    ).toEqual({ ok: true, value: { email: 'ana@exemplu.ro', password: ' secret ' } });
  });

  it('requires both fields', () => {
    expect(validateCredentials({ email: '  ', password: '' }, 'login')).toEqual({
      ok: false,
      errors: { email: 'Emailul este obligatoriu.', password: 'Parola este obligatorie.' },
    });
  });

  it('rejects an email without @ or without a domain', () => {
    for (const email of ['ana', 'ana@', 'ana@exemplu', 'ana @exemplu.ro']) {
      const result = validateCredentials({ email, password: 'secret' }, 'login');
      expect(result.ok).toBe(false);
    }
  });

  it('does not check the password length (the server decides)', () => {
    expect(validateCredentials({ email: 'ana@exemplu.ro', password: '1' }, 'login').ok).toBe(true);
  });
});

describe('validateCredentials – register', () => {
  const email = 'ana@exemplu.ro';

  it('accepts matching passwords of the minimum length', () => {
    const password = 'a'.repeat(PASSWORD_MIN_LENGTH);
    expect(validateCredentials({ email, password, confirmPassword: password }, 'register')).toEqual(
      { ok: true, value: { email, password } },
    );
  });

  it(`rejects passwords shorter than ${PASSWORD_MIN_LENGTH} characters`, () => {
    const password = 'a'.repeat(PASSWORD_MIN_LENGTH - 1);
    const result = validateCredentials({ email, password, confirmPassword: password }, 'register');
    expect(result).toEqual({
      ok: false,
      errors: { password: `Parola trebuie să aibă cel puțin ${PASSWORD_MIN_LENGTH} caractere.` },
    });
  });

  it('requires the confirmation and checks that it matches', () => {
    expect(validateCredentials({ email, password: 'secret1' }, 'register')).toEqual({
      ok: false,
      errors: { confirmPassword: 'Confirmă parola.' },
    });
    expect(
      validateCredentials({ email, password: 'secret1', confirmPassword: 'secret2' }, 'register'),
    ).toEqual({ ok: false, errors: { confirmPassword: 'Parolele nu coincid.' } });
  });
});

describe('describeAuthError', () => {
  it('wrong email or password: one message for the whole form', () => {
    expect(describeAuthError({ code: 'invalid_credentials', message: 'x', status: 400 })).toEqual({
      field: 'form',
      message: 'Email sau parolă greșită.',
    });
  });

  it('email already used: under the email field', () => {
    for (const code of ['user_already_exists', 'email_exists']) {
      expect(describeAuthError({ code, message: 'x', status: 422 }).field).toBe('email');
    }
  });

  it('weak password: under the password field', () => {
    expect(describeAuthError({ code: 'weak_password', message: 'x', status: 422 }).field).toBe(
      'password',
    );
  });

  it('understands older servers that send only the message', () => {
    expect(describeAuthError({ message: 'Invalid login credentials', status: 400 }).message).toBe(
      'Email sau parolă greșită.',
    );
    expect(describeAuthError({ message: 'User already registered', status: 400 }).field).toBe(
      'email',
    );
  });

  it('no connection: asks to check the internet', () => {
    const offline = { name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 };
    expect(describeAuthError(offline).message).toMatch(/internetul/);
  });

  it('anything else: a general message for the whole form', () => {
    expect(describeAuthError({ code: 'unexpected_failure', message: 'x', status: 500 })).toEqual({
      field: 'form',
      message: 'A apărut o eroare. Încearcă din nou.',
    });
  });
});
