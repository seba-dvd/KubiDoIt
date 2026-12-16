import {
  formatDue,
  STATUS_COLORS,
  type Category,
  type Task,
  type TaskStatus,
} from '@kubidoit/shared';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text, useTheme } from 'react-native-paper';

import { useTasks } from '@/state/tasks-context';

import { StatusBadge } from './StatusBadge';

interface TaskCardProps {
  task: Task;
  status: TaskStatus;
  /** The task's category, shown as a label under the deadline. */
  category?: Category | null;
}

export function TaskCard({ task, status, category = null }: TaskCardProps) {
  const { removeTask, setTaskStatus } = useTasks();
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
        {category && (
          <View
            style={[
              styles.categoryTag,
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
        {/* Card.Actions passes props to each child, so no fragment here: an array of buttons. */}
        {task.manual_status === null ? (
          [
            <Button key="complete" mode="text" onPress={() => setTaskStatus(task.id, 'completed')}>
              Complet
            </Button>,
            <Button key="cancel" mode="text" onPress={() => setTaskStatus(task.id, 'canceled')}>
              Anulează
            </Button>,
          ]
        ) : (
          <Button mode="text" onPress={() => setTaskStatus(task.id, null)}>
            Reactivează
          </Button>
        )}
        <Button mode="text" textColor={theme.colors.error} onPress={() => removeTask(task.id)}>
          Șterge
        </Button>
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderLeftWidth: 5 },
  content: { gap: 6 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1 },
  closed: { textDecorationLine: 'line-through' },
  categoryTag: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
});
