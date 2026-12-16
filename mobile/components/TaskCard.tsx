import {
  DELETE_CONFIRM,
  formatDue,
  STATUS_COLORS,
  type Category,
  type Task,
  type TaskStatus,
} from '@kubidoit/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Dialog, Portal, Text, useTheme } from 'react-native-paper';

import { useTasks } from '@/state/tasks-context';

import { StatusBadge } from './StatusBadge';

interface TaskCardProps {
  task: Task;
  status: TaskStatus;
  /** The task's category, shown as a label under the deadline. */
  category?: Category | null;
  /** For a group task (R8): its group, e.g. „Maria · Familia”, shown as a label. */
  groupLabel?: string | null;
}

export function TaskCard({ task, status, category = null, groupLabel = null }: TaskCardProps) {
  const { removeTask, setTaskStatus } = useTasks();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const theme = useTheme();
  const isClosed = status === 'completed' || status === 'canceled';

  return (
    <Card mode="contained" style={[styles.card, { borderLeftColor: STATUS_COLORS[status] }]}>
      <Card.Content style={styles.content}>
        <View style={styles.header}>
          <Text
            variant="titleMedium"
            style={[
              styles.title,
              isClosed && { color: theme.colors.outline },
              isClosed && styles.closed,
            ]}
          >
            {task.title}
          </Text>
          <StatusBadge status={status} />
        </View>
        <Text variant="bodyMedium">Termen: {formatDue(task.due_at)}</Text>
        {task.is_critical && (
          <View style={[styles.tag, { backgroundColor: theme.colors.errorContainer }]}>
            <Text variant="labelMedium" style={{ color: theme.colors.onErrorContainer }}>
              Critic
            </Text>
          </View>
        )}
        {groupLabel && (
          <View style={[styles.tag, { backgroundColor: theme.colors.tertiaryContainer }]}>
            <Text variant="labelMedium" style={{ color: theme.colors.onTertiaryContainer }}>
              {groupLabel}
            </Text>
          </View>
        )}
        {category && (
          <View
            style={[
              styles.tag,
              { backgroundColor: category.color ?? theme.colors.secondaryContainer },
            ]}
          >
            <Text
              variant="labelMedium"
              style={{ color: category.color ? '#FFFFFF' : theme.colors.onSecondaryContainer }}
            >
              {category.name}
            </Text>
          </View>
        )}
      </Card.Content>
      <Card.Actions>
        {task.manual_status === null && (
          <Button mode="text" onPress={() => setTaskStatus(task.id, 'completed')}>
            Complet
          </Button>
        )}
        {task.manual_status === null && (
          <Button mode="text" onPress={() => setTaskStatus(task.id, 'canceled')}>
            Anulează
          </Button>
        )}
        {task.manual_status !== null && (
          <Button mode="text" onPress={() => setTaskStatus(task.id, null)}>
            Reactivează
          </Button>
        )}
        <Button
          mode="text"
          textColor={theme.colors.error}
          onPress={() => setConfirmingDelete(true)}
        >
          Șterge
        </Button>
      </Card.Actions>
      <Portal>
        <Dialog visible={confirmingDelete} onDismiss={() => setConfirmingDelete(false)}>
          <Dialog.Title>{DELETE_CONFIRM.title}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">{DELETE_CONFIRM.message(task.title)}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmingDelete(false)}>{DELETE_CONFIRM.cancel}</Button>
            <Button
              textColor={theme.colors.error}
              onPress={() => {
                setConfirmingDelete(false);
                removeTask(task.id);
              }}
            >
              {DELETE_CONFIRM.confirm}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderLeftWidth: 5 },
  content: { gap: 6 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1 },
  closed: { textDecorationLine: 'line-through' },
  tag: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
});
