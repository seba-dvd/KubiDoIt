/** Same limit as the `name` check constraint on `public.groups`. */
export const GROUP_NAME_MAX_LENGTH = 60;

/** Invite codes are 10 hex characters; users may type them in lower case or with spaces. */
export function normalizeInviteCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase();
}

export type GroupNameValidation = { ok: true; name: string } | { ok: false; error: string };

/** Validates the „Grup nou” form. On success, the name is trimmed. */
export function validateGroupName(name: string): GroupNameValidation {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: 'Numele grupului este obligatoriu.' };
  if (trimmed.length > GROUP_NAME_MAX_LENGTH) {
    return {
      ok: false,
      error: `Numele grupului poate avea cel mult ${GROUP_NAME_MAX_LENGTH} de caractere.`,
    };
  }
  return { ok: true, name: trimmed };
}

export type InviteCodeValidation = { ok: true; code: string } | { ok: false; error: string };

/** Validates the „Intră într-un grup” form before calling join_group. */
export function validateInviteCode(code: string): InviteCodeValidation {
  const normalized = normalizeInviteCode(code);
  if (!normalized) return { ok: false, error: 'Introdu codul de invitație.' };
  if (!/^[0-9A-F]{10}$/.test(normalized)) {
    return { ok: false, error: 'Codul are 10 caractere: cifre și literele A–F.' };
  }
  return { ok: true, code: normalized };
}

/** Turns an error from the group functions (#40) into a Romanian message. */
export function describeGroupError(error: { message: string; code?: string }): string {
  if (error.message.includes('invalid_invite_code')) {
    return 'Nu există niciun grup cu acest cod. Verifică-l și încearcă din nou.';
  }
  if (error.message.includes('only_author_can_move_task')) {
    return 'Doar cine a creat activitatea o poate muta în alt grup sau în lista personală.';
  }
  if (error.code === '42501') {
    return 'Nu ai drept să faci această modificare în grup.';
  }
  return 'A apărut o eroare. Încearcă din nou.';
}
