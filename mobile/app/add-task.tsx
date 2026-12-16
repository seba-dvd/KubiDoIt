import {
  NO_CATEGORY_LABEL,
  TITLE_MAX_LENGTH,
  tomorrowAtNoon,
  validateNewTask,
  type NewTaskErrors,
} from '@kubidoit/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, Switch, Text, TextInput } from 'react-native-paper';

import { DueDateField } from '@/components/DueDateField';
import { askReminderPermission, type ReminderPermission } from '@/lib/notifications';
import { useGroups } from '@/state/groups-context';
import { useTasks } from '@/state/tasks-context';

export default function AddTaskScreen() {
  const { addTask, categories, error } = useTasks();
  const { groups } = useGroups();
  // Opened from „Grupuri” → „Adaugă”: that group is already chosen.
  const params = useLocalSearchParams<{ groupId?: string }>();
  /** `null` means a personal task (R8). */
  const [groupId, setGroupId] = useState<string | null>(params.groupId ?? null);
  const [title, setTitle] = useState('');
  /** `null` means „Fără categorie”. */
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [due, setDue] = useState(() => tomorrowAtNoon());
  const [critical, setCritical] = useState(false);
  const [permission, setPermission] = useState<ReminderPermission | null>(null);
  const [errors, setErrors] = useState<NewTaskErrors>({});
  const [saving, setSaving] = useState(false);

  async function handleCriticalChange(checked: boolean) {
    setCritical(checked);
    // The first time „Critic” is turned on, the phone asks for notifications.
    if (checked) setPermission(await askReminderPermission());
  }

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
    // A group left meanwhile is not sent.
    const group = groups.some((g) => g.id === groupId) ? groupId : null;
    const ok = await addTask({
      ...result.value,
      category_id: category,
      is_critical: critical,
      group_id: group,
    });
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
      {groups.length > 0 && (
        <>
          <Text variant="labelLarge" style={styles.label}>
            Grup
          </Text>
          <View style={styles.chips} accessibilityRole="radiogroup">
            {[{ id: null, name: 'Personală' }, ...groups].map((group) => {
              const isSelected = groupId === group.id;
              return (
                <Chip
                  key={group.id ?? 'personal'}
                  icon={group.id ? 'account-group-outline' : 'account-outline'}
                  selected={isSelected}
                  mode={isSelected ? 'flat' : 'outlined'}
                  disabled={saving}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  onPress={() => setGroupId(group.id)}
                >
                  {group.name}
                </Chip>
              );
            })}
          </View>
        </>
      )}
      <View style={styles.critical}>
        <Text variant="bodyLarge">Critic</Text>
        <Switch
          value={critical}
          onValueChange={(checked) => {
            void handleCriticalChange(checked);
          }}
          disabled={saving}
          accessibilityLabel="Critic"
        />
      </View>
      <HelperText
        type={critical && isBlocked(permission) ? 'error' : 'info'}
        visible
        style={styles.criticalHint}
      >
        {criticalHint(critical, permission)}
      </HelperText>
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

function isBlocked(permission: ReminderPermission | null): boolean {
  return permission === 'denied' || permission === 'unsupported';
}

/** Under „Critic”: what the reminder does, or why it will not appear. */
function criticalHint(critical: boolean, permission: ReminderPermission | null): string {
  if (critical && permission === 'denied') {
    return 'Notificările sunt blocate pentru KubiDoIt, așa că nu vei primi remindere. Le poți permite din setările telefonului.';
  }
  if (critical && permission === 'unsupported') {
    return 'Aici nu se pot trimite notificări; reminderele apar doar în aplicația de pe telefon.';
  }
  return 'Primești o notificare cu o oră înainte de termen, chiar dacă aplicația e închisă.';
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 4 },
  label: { marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4, marginBottom: 16 },
  critical: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  criticalHint: { marginBottom: 8 },
});
