import { GROUP_NAME_MAX_LENGTH, validateGroupName, validateInviteCode } from '@kubidoit/shared';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useGroups } from '../state/groups-context';

export type GroupDialogMode = 'create' | 'join';

interface GroupDialogProps {
  /** Which form to show, or `null` when the dialog is closed. */
  mode: GroupDialogMode | null;
  onClose: () => void;
  /** Called with the ID of the group just created or joined. */
  onDone: (groupId: string) => void;
}

/** The same texts as on mobile (`mobile/components/GroupDialog.tsx`). */
const TEXT = {
  create: {
    title: 'Grup nou',
    label: 'Numele grupului',
    placeholder: 'ex. Familia',
    action: 'Creează',
  },
  join: {
    title: 'Intră într-un grup',
    label: 'Cod de invitație',
    placeholder: 'ex. 3F9A0C12BE',
    action: 'Intră',
  },
} as const;

/** „Grup nou” (a name) or „Intră într-un grup” (the invite code from another member), R8. */
export function GroupDialog({ mode, onClose, onDone }: GroupDialogProps) {
  const { createGroup, joinGroup } = useGroups();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const text = TEXT[mode ?? 'create'];

  // The native <dialog> keeps the focus inside it and closes with Esc.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (mode && !dialog.open) dialog.showModal();
    if (!mode && dialog.open) dialog.close();
  }, [mode]);

  function close() {
    setValue('');
    setError('');
    onClose();
  }

  function fail(message: string) {
    setError(message);
    inputRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !mode) return;

    let send: () => ReturnType<typeof createGroup>;
    if (mode === 'create') {
      const checked = validateGroupName(value);
      if (!checked.ok) return fail(checked.error);
      send = () => createGroup(checked.name);
    } else {
      const checked = validateInviteCode(value);
      if (!checked.ok) return fail(checked.error);
      send = () => joinGroup(checked.code);
    }

    setSaving(true);
    const result = await send();
    setSaving(false);
    if ('error' in result) return fail(result.error);
    setValue('');
    setError('');
    onDone(result.id);
  }

  return (
    <dialog ref={dialogRef} className="dialog" aria-labelledby="group-dialog-title" onClose={close}>
      <form className="stack" onSubmit={handleSubmit} noValidate>
        <h2 id="group-dialog-title">{text.title}</h2>
        <div className="field">
          <label htmlFor="group-dialog-input">{text.label}</label>
          <input
            ref={inputRef}
            id="group-dialog-input"
            className={mode === 'join' ? 'input input--code' : 'input'}
            required
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={text.placeholder}
            maxLength={mode === 'join' ? 14 : GROUP_NAME_MAX_LENGTH}
            autoComplete="off"
            spellCheck={mode !== 'join'}
            disabled={saving}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'group-dialog-error' : undefined}
          />
          {error && (
            <span id="group-dialog-error" className="field-error">
              {error}
            </span>
          )}
        </div>
        <div className="dialog__actions">
          <button type="button" className="btn" onClick={close}>
            Renunță
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {text.action}
          </button>
        </div>
      </form>
    </dialog>
  );
}
