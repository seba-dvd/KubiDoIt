import { describe, expect, it } from 'vitest';

import {
  describeGroupError,
  GROUP_NAME_MAX_LENGTH,
  normalizeInviteCode,
  validateGroupName,
  validateInviteCode,
} from './groups';

describe('validateGroupName', () => {
  it('trims the name', () => {
    expect(validateGroupName('  Proiect SOPM ')).toEqual({ ok: true, name: 'Proiect SOPM' });
  });

  it('refuses an empty name', () => {
    expect(validateGroupName('   ')).toEqual({
      ok: false,
      error: 'Numele grupului este obligatoriu.',
    });
  });

  it('refuses a name longer than the database allows', () => {
    expect(validateGroupName('a'.repeat(GROUP_NAME_MAX_LENGTH)).ok).toBe(true);
    expect(validateGroupName('a'.repeat(GROUP_NAME_MAX_LENGTH + 1)).ok).toBe(false);
  });
});

describe('invite codes', () => {
  it('normalizes spaces and lower case', () => {
    expect(normalizeInviteCode(' 0a1b2 c3d4e ')).toBe('0A1B2C3D4E');
  });

  it('accepts 10 hex characters', () => {
    expect(validateInviteCode('0a1b2c3d4e')).toEqual({ ok: true, code: '0A1B2C3D4E' });
  });

  it('refuses an empty code or one with the wrong format', () => {
    expect(validateInviteCode('')).toEqual({ ok: false, error: 'Introdu codul de invitație.' });
    expect(validateInviteCode('ZZZ').ok).toBe(false);
    expect(validateInviteCode('0A1B2C3D4E5').ok).toBe(false);
  });
});

describe('describeGroupError', () => {
  it('explains a wrong invite code', () => {
    expect(describeGroupError({ code: 'P0002', message: 'invalid_invite_code' })).toMatch(
      /^Nu există niciun grup cu acest cod/,
    );
  });

  it('explains that only the author moves a task', () => {
    expect(describeGroupError({ code: '42501', message: 'only_author_can_move_task' })).toMatch(
      /^Doar cine a creat activitatea/,
    );
  });

  it('falls back to a generic message', () => {
    expect(describeGroupError({ message: 'boom' })).toBe('A apărut o eroare. Încearcă din nou.');
  });
});
