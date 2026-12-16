import { describe, expect, it } from 'vitest';

import {
  checkPasswordStrength,
  confirmationSentMessage,
  describeAuthError,
  PASSWORD_MIN_LENGTH,
  parseAuthRedirect,
  PASSWORD_RESET_SENT,
  validateCredentials,
  validateEmail,
  validateNewPassword,
} from './auth';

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

  it('accepts matching passwords of the minimum length that meet every rule', () => {
    const password = 'Parola12';
    expect(password).toHaveLength(PASSWORD_MIN_LENGTH);
    expect(validateCredentials({ email, password, confirmPassword: password }, 'register')).toEqual(
      { ok: true, value: { email, password } },
    );
  });

  it(`rejects passwords shorter than ${PASSWORD_MIN_LENGTH} characters`, () => {
    const password = 'Parola1'; // 7 characters, every other rule met
    const result = validateCredentials({ email, password, confirmPassword: password }, 'register');
    expect(result).toEqual({
      ok: false,
      errors: { password: `Parola trebuie să aibă: cel puțin ${PASSWORD_MIN_LENGTH} caractere.` },
    });
  });

  it('lists every missing rule in one message', () => {
    const password = 'parolamea'; // long enough, but no upper-case letter and no digit
    const result = validateCredentials({ email, password, confirmPassword: password }, 'register');
    expect(result).toEqual({
      ok: false,
      errors: { password: 'Parola trebuie să aibă: o literă mare, o cifră.' },
    });
  });

  it('requires the confirmation and checks that it matches', () => {
    expect(validateCredentials({ email, password: 'Secret12' }, 'register')).toEqual({
      ok: false,
      errors: { confirmPassword: 'Confirmă parola.' },
    });
    expect(
      validateCredentials({ email, password: 'Secret12', confirmPassword: 'Secret13' }, 'register'),
    ).toEqual({ ok: false, errors: { confirmPassword: 'Parolele nu coincid.' } });
  });

  it('keeps old accounts working: the new rules do not apply at login', () => {
    expect(validateCredentials({ email, password: 'secret' }, 'login').ok).toBe(true);
  });
});

describe('checkPasswordStrength', () => {
  const met = (password: string) =>
    Object.fromEntries(checkPasswordStrength(password).map((rule) => [rule.id, rule.met]));

  it('lists the four rules in the order the form shows them', () => {
    expect(checkPasswordStrength('').map((rule) => rule.id)).toEqual([
      'length',
      'lower',
      'upper',
      'digit',
    ]);
  });

  it('marks each rule on its own', () => {
    expect(met('Parola12')).toEqual({ length: true, lower: true, upper: true, digit: true });
    expect(met('PAROLA12')).toEqual({ length: true, lower: false, upper: true, digit: true });
    expect(met('parola12')).toEqual({ length: true, lower: true, upper: false, digit: true });
    expect(met('Parolaaa')).toEqual({ length: true, lower: true, upper: true, digit: false });
    expect(met('Pa1')).toEqual({ length: false, lower: true, upper: true, digit: true });
  });

  it('like the server, counts only ASCII letters (ă, Ș are not lower / upper letters)', () => {
    expect(met('ăăăăȘȘȘ1')).toEqual({ length: true, lower: false, upper: false, digit: true });
  });

  it('uses PASSWORD_MIN_LENGTH in the length label', () => {
    expect(checkPasswordStrength('')[0].label).toBe(`Cel puțin ${PASSWORD_MIN_LENGTH} caractere`);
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

  it('weak password: under the password field, with the real rules', () => {
    const weak = describeAuthError({ code: 'weak_password', message: 'x', status: 422 });
    expect(weak.field).toBe('password');
    expect(weak.message).toContain(`${PASSWORD_MIN_LENGTH} caractere`);
  });

  it('understands older servers that send only the message', () => {
    expect(describeAuthError({ message: 'Invalid login credentials', status: 400 }).message).toBe(
      'Email sau parolă greșită.',
    );
    expect(describeAuthError({ message: 'User already registered', status: 400 }).field).toBe(
      'email',
    );
  });

  it('same password as before: under the password field', () => {
    expect(describeAuthError({ code: 'same_password', message: 'x', status: 422 })).toEqual({
      field: 'password',
      message: 'Parola nouă trebuie să fie diferită de cea veche.',
    });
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

describe('validateNewPassword', () => {
  it('accepts a password that meets every rule, confirmed', () => {
    expect(validateNewPassword('Parola12', 'Parola12')).toEqual({ ok: true, password: 'Parola12' });
  });

  it('uses the registration rules and lists what is missing', () => {
    expect(validateNewPassword('parolamea', 'parolamea')).toEqual({
      ok: false,
      errors: { password: 'Parola trebuie să aibă: o literă mare, o cifră.' },
    });
  });

  it('requires both fields and a matching confirmation', () => {
    expect(validateNewPassword('', '')).toEqual({
      ok: false,
      errors: { password: 'Parola este obligatorie.', confirmPassword: 'Confirmă parola.' },
    });
    expect(validateNewPassword('Parola12', 'Parola13')).toEqual({
      ok: false,
      errors: { confirmPassword: 'Parolele nu coincid.' },
    });
  });
});

describe('PASSWORD_RESET_SENT', () => {
  it('does not say whether the address has an account', () => {
    expect(PASSWORD_RESET_SENT).toMatch(/^Dacă adresa are cont/);
  });
});

describe('confirmationSentMessage', () => {
  it('names the address the email went to', () => {
    expect(confirmationSentMessage('ana@exemplu.ro')).toContain('ana@exemplu.ro');
  });
});

describe('parseAuthRedirect', () => {
  it('reads the session from the fragment of a reset link', () => {
    expect(
      parseAuthRedirect(
        'kubidoit://parola-noua#access_token=AT&expires_in=3600&refresh_token=RT&token_type=bearer&type=recovery',
      ),
    ).toEqual({ kind: 'session', accessToken: 'AT', refreshToken: 'RT', type: 'recovery' });
  });

  it('reads the session of a confirmation link (type signup)', () => {
    expect(parseAuthRedirect('kubidoit://#access_token=AT&refresh_token=RT&type=signup')).toEqual({
      kind: 'session',
      accessToken: 'AT',
      refreshToken: 'RT',
      type: 'signup',
    });
  });

  it('reads a PKCE code from the query', () => {
    expect(parseAuthRedirect('https://kubidoit.example/parola-noua?code=abc')).toEqual({
      kind: 'code',
      code: 'abc',
    });
  });

  it('turns an expired link into a Romanian message', () => {
    const result = parseAuthRedirect(
      'kubidoit://parola-noua#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
    );
    expect(result).toMatchObject({ kind: 'error', code: 'otp_expired' });
    const message = result?.kind === 'error' ? result.message : '';
    expect(message).toMatch(/nu mai este valid/);
    expect(message).toMatch(/cel mai nou email/);
  });

  it('gives a general message for other errors', () => {
    expect(parseAuthRedirect('kubidoit://?error=server_error')).toMatchObject({
      kind: 'error',
      code: null,
      message: 'Linkul nu a putut fi folosit. Încearcă din nou.',
    });
  });

  it('ignores ordinary links', () => {
    expect(parseAuthRedirect('kubidoit://')).toBeNull();
    expect(parseAuthRedirect('https://kubidoit.example/tasks?status=done')).toBeNull();
    expect(parseAuthRedirect('kubidoit://#access_token=AT')).toBeNull();
    expect(parseAuthRedirect('kubidoit://#x=1?code=abc')).toBeNull();
    expect(parseAuthRedirect('kubidoit://?code=%E0%A4%A')).toBeNull();
  });
});

describe('validateEmail', () => {
  it('accepts a trimmed valid address', () => {
    expect(validateEmail('  ana@exemplu.ro ')).toBeNull();
  });

  it('requires an address of the form nume@exemplu.ro', () => {
    expect(validateEmail(' ')).toBe('Emailul este obligatoriu.');
    expect(validateEmail('ana@exemplu')).toMatch(/email valid/);
  });
});
