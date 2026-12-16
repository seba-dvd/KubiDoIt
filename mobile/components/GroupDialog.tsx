import { GROUP_NAME_MAX_LENGTH, validateGroupName, validateInviteCode } from '@kubidoit/shared';
import { useState } from 'react';
import { Button, Dialog, HelperText, Portal, TextInput } from 'react-native-paper';

import { useGroups } from '@/state/groups-context';

export type GroupDialogMode = 'create' | 'join';

interface GroupDialogProps {
  /** Which form to show, or `null` when the dialog is closed. */
  mode: GroupDialogMode | null;
  onDismiss: () => void;
  /** Called with the ID of the group just created or joined. */
  onDone: (groupId: string) => void;
}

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

/** „Grup nou” (name) or „Intră într-un grup” (invite code from another member), R8. */
export function GroupDialog({ mode, onDismiss, onDone }: GroupDialogProps) {
  const { createGroup, joinGroup } = useGroups();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const text = TEXT[mode ?? 'create'];

  function close() {
    setValue('');
    setError('');
    onDismiss();
  }

  async function save() {
    if (saving || !mode) return;
    let send: () => ReturnType<typeof createGroup>;
    if (mode === 'create') {
      const checked = validateGroupName(value);
      if (!checked.ok) return setError(checked.error);
      send = () => createGroup(checked.name);
    } else {
      const checked = validateInviteCode(value);
      if (!checked.ok) return setError(checked.error);
      send = () => joinGroup(checked.code);
    }

    setSaving(true);
    const result = await send();
    setSaving(false);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    setValue('');
    setError('');
    onDone(result.id);
  }

  return (
    <Portal>
      <Dialog visible={mode !== null} onDismiss={close}>
        <Dialog.Title>{text.title}</Dialog.Title>
        <Dialog.Content>
          <TextInput
            label={text.label}
            mode="outlined"
            placeholder={text.placeholder}
            value={value}
            onChangeText={setValue}
            maxLength={mode === 'join' ? 14 : GROUP_NAME_MAX_LENGTH}
            autoCapitalize={mode === 'join' ? 'characters' : 'sentences'}
            autoCorrect={mode !== 'join'}
            error={Boolean(error)}
            disabled={saving}
            returnKeyType="done"
            onSubmitEditing={() => {
              void save();
            }}
            autoFocus
          />
          <HelperText type="error" visible={Boolean(error)}>
            {error}
          </HelperText>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={close}>Renunță</Button>
          <Button
            mode="contained"
            loading={saving}
            disabled={saving}
            onPress={() => {
              void save();
            }}
          >
            {text.action}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
