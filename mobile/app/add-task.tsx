import {
  NO_CATEGORY_LABEL,
  TITLE_MAX_LENGTH,
  tomorrowAtNoon,
  validateNewTask,
  type NewTaskErrors,
} from '@kubidoit/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, Text, TextInput } from 'react-native-paper';

import { DueDateField } from '@/components/DueDateField';
import { useTasks } from '@/state/tasks-context';

export default function AddTaskScreen() {
  const { addTask, categories, error } = useTasks();
  const [title, setTitle] = useState('');
  /** `null` means „Fără categorie”. */
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [due, setDue] = useState(() => tomorrowAtNoon());
  const [errors, setErrors] = useState<NewTaskErrors>({});
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    const result = validateNewTask({
      title,
      due_at: Number.isNaN(due.getTime()) ? '' : due.toISOString(),
    });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    // A category deleted meanwhile is not sent.
    const category = categories.some((c) => c.id === categoryId) ? categoryId : null;
    const ok = await addTask({ ...result.value, category_id: category });
    setSaving(false);
    if (ok) router.back();
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
    >
      <TextInput
        label="Titlu"
        mode="outlined"
        value={title}
        onChangeText={setTitle}
        maxLength={TITLE_MAX_LENGTH}
        disabled={saving}
        error={Boolean(errors.title)}
        returnKeyType="done"
        onSubmitEditing={() => {
          void save();
        }}
        autoFocus
      />
      <HelperText type="error" visible={Boolean(errors.title)}>
        {errors.title}
      </HelperText>
      <DueDateField value={due} onChange={setDue} />
      <HelperText type="error" visible={Boolean(errors.due_at)}>
        {errors.due_at}
      </HelperText>
      <Text variant="labelLarge" style={styles.label}>
        Categorie
      </Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {[{ id: null, name: NO_CATEGORY_LABEL }, ...categories].map((category) => {
          const isSelected = categoryId === category.id;
          return (
            <Chip
              key={category.id ?? 'none'}
              selected={isSelected}
              showSelectedCheck
              mode={isSelected ? 'flat' : 'outlined'}
              disabled={saving}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              onPress={() => setCategoryId(category.id)}
            >
              {category.name}
            </Chip>
          );
        })}
      </View>
      {error && (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      )}
      <Button
        mode="contained"
        icon="plus"
        loading={saving}
        disabled={saving}
        onPress={() => {
          void save();
        }}
      >
        Adaugă
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 4 },
  label: { marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4, marginBottom: 16 },
});
