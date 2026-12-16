import { CATEGORY_NAME_MAX_LENGTH, validateCategoryName } from '@kubidoit/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { useTasks } from '@/state/tasks-context';

interface CategoryDialogProps {
  visible: boolean;
  onDismiss: () => void;
}

/**
 * „Categorie nouă” (wireframe 04), as on web: name of a new personal category, and the user's
 * own categories, each with × to delete it. Predefined ones cannot be deleted.
 */
export function CategoryDialog({ visible, onDismiss }: CategoryDialogProps) {
  const { categories, addCategory, removeCategory } = useTasks();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const own = categories.filter((category) => category.user_id !== null);

  function close() {
    setName('');
    setError('');
    onDismiss();
  }

  async function save() {
    if (saving) return;
    const result = validateCategoryName(name, categories);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaving(true);
    const saved = await addCategory(result.value);
    setSaving(false);
    if (saved) close();
    else setError('Categoria nu a putut fi salvată. Verifică conexiunea și încearcă din nou.');
  }

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={close}>
        <Dialog.Title>Categorie nouă</Dialog.Title>
        <Dialog.Content>
          <TextInput
            label="Nume"
            mode="outlined"
            placeholder="ex. Sport"
            value={name}
            onChangeText={setName}
            maxLength={CATEGORY_NAME_MAX_LENGTH}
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
          {own.length > 0 && (
            <>
              <Text variant="bodyMedium">Categoriile tale (poți șterge cu ×):</Text>
              <View style={styles.chips}>
                {own.map((category) => (
                  <Chip
                    key={category.id}
                    mode="outlined"
                    onClose={() => void removeCategory(category.id)}
                    closeIconAccessibilityLabel={`Șterge categoria ${category.name}`}
                  >
                    {category.name}
                  </Chip>
                ))}
              </View>
            </>
          )}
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
            Salvează
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
});
