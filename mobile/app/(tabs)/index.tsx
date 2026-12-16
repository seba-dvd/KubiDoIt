import {
  computeStatus,
  countByStatus,
  countLabel,
  filterByCategory,
  groupByCategory,
  NO_CATEGORY_LABEL,
  sortTasksForDisplay,
  STATUS_LABELS,
  STATUS_ORDER,
  type Task,
  type TaskStatus,
} from '@kubidoit/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, SectionList, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Chip,
  FAB,
  Icon,
  Snackbar,
  Switch,
  Text,
  useTheme,
} from 'react-native-paper';

import { CategoryDialog } from '@/components/CategoryDialog';
import { TaskCard } from '@/components/TaskCard';
import { useNow } from '@/hooks/useNow';
import { useGroups } from '@/state/groups-context';
import { useTasks } from '@/state/tasks-context';

type Filter = 'all' | TaskStatus;

interface TaskSection {
  key: string;
  /** `null` when the list is not grouped: no section header. */
  title: string | null;
  data: Task[];
}

export default function TasksScreen() {
  const { tasks, categories, status, refreshing, error, reload, refresh, dismissError } =
    useTasks();
  const { groups } = useGroups();
  const now = useNow();
  const theme = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [grouped, setGrouped] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);

  if (status === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.centered}>
        <Icon source="cloud-alert-outline" size={56} color={theme.colors.error} />
        <Text variant="titleMedium" style={styles.emptyTitle}>
          Eroare la încărcare
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.emptySubtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          {error}
        </Text>
        <Button mode="contained" icon="refresh" onPress={reload}>
          Reîncearcă
        </Button>
      </View>
    );
  }

  // A deleted category no longer filters anything.
  const selected = selectedCategories.filter((id) => categories.some((c) => c.id === id));
  // Category filter first, then status: the status counts follow the chosen categories (as on web).
  const inCategories = filterByCategory(sortTasksForDisplay(tasks, now), selected);
  const visible = inCategories.filter(
    (task) => filter === 'all' || computeStatus(task, now) === filter,
  );

  const counts = countByStatus(inCategories, now);
  const options: { value: Filter; label: string }[] = [
    { value: 'all', label: `Toate (${inCategories.length})` },
    ...STATUS_ORDER.map((taskStatus) => ({
      value: taskStatus,
      label: `${STATUS_LABELS[taskStatus]} (${counts[taskStatus]})`,
    })),
  ];

  // One section per category, in the order of the list; „Fără categorie” last.
  const sections: TaskSection[] =
    visible.length === 0
      ? []
      : grouped
        ? groupByCategory(visible, categories).map((group) => ({
            key: group.category?.id ?? 'none',
            title: `${group.category?.name ?? NO_CATEGORY_LABEL} (${group.tasks.length})`,
            data: group.tasks,
          }))
        : [{ key: 'all', title: null, data: visible }];

  const isEmptyDatabase = tasks.length === 0;

  function toggleCategory(id: string) {
    setSelectedCategories(
      selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id],
    );
  }

  function showAll() {
    setFilter('all');
    setSelectedCategories([]);
  }

  const header = (
    <View style={styles.header}>
      <View style={styles.row}>
        <Text variant="titleSmall">Categorii</Text>
        {selected.length > 0 && (
          <Button compact mode="text" onPress={() => setSelectedCategories([])}>
            Resetează
          </Button>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {categories.map((category) => {
          const isSelected = selected.includes(category.id);
          return (
            <Chip
              key={category.id}
              selected={isSelected}
              showSelectedCheck
              mode={isSelected ? 'flat' : 'outlined'}
              onPress={() => toggleCategory(category.id)}
            >
              {category.name}
            </Chip>
          );
        })}
        <Chip icon="plus" mode="outlined" onPress={() => setDialogVisible(true)}>
          categorie nouă
        </Chip>
      </ScrollView>
      <View style={styles.row}>
        <Text
          variant="bodySmall"
          style={[styles.summary, { color: theme.colors.onSurfaceVariant }]}
        >
          {selected.length > 0
            ? countLabel(selected.length, 'categorie selectată', 'categorii selectate')
            : 'Toate categoriile'}{' '}
          · {countLabel(visible.length, 'activitate', 'activități')}
        </Text>
        <View style={styles.switchRow}>
          <Text variant="bodyMedium">Grupează</Text>
          <Switch
            value={grouped}
            onValueChange={setGrouped}
            accessibilityLabel="Grupează pe categorii"
          />
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {options.map((option) => (
          <Chip
            key={option.value}
            selected={filter === option.value}
            showSelectedCheck={true}
            mode={filter === option.value ? 'flat' : 'outlined'}
            onPress={() => setFilter(option.value)}
          >
            {option.label}
          </Chip>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        extraData={now}
        keyExtractor={(task) => task.id}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            status={computeStatus(item, now)}
            category={categories.find((category) => category.id === item.category_id) ?? null}
            groupLabel={groups.find((group) => group.id === item.group_id)?.name ?? null}
          />
        )}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text
              variant="titleSmall"
              style={[styles.sectionTitle, { backgroundColor: theme.colors.background }]}
            >
              {section.title}
            </Text>
          ) : null
        }
        stickySectionHeadersEnabled
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.list, visible.length === 0 && styles.emptyList]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void refresh();
            }}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon
              source={isEmptyDatabase ? 'clipboard-check-outline' : 'filter-off-outline'}
              size={56}
              color={theme.colors.outline}
            />
            <Text variant="titleMedium" style={styles.emptyTitle}>
              {isEmptyDatabase
                ? 'Nu ai nicio activitate încă'
                : 'Nicio activitate pentru filtrele alese'}
            </Text>
            <Text
              variant="bodyMedium"
              style={[styles.emptySubtitle, { color: theme.colors.onSurfaceVariant }]}
            >
              {isEmptyDatabase
                ? 'Adaugă prima ta activitate pentru a începe să-ți organizezi ziua.'
                : 'Încearcă un alt filtru sau revino la toate activitățile.'}
            </Text>
            {isEmptyDatabase ? (
              <Button
                mode="contained"
                icon="plus"
                onPress={() => router.push('/add-task' as never)}
              >
                Adaugă activitate
              </Button>
            ) : (
              <Button mode="outlined" onPress={showAll}>
                Arată toate
              </Button>
            )}
          </View>
        }
      />
      <FAB icon="plus" style={styles.fab} onPress={() => router.push('/add-task' as never)} />
      <CategoryDialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)} />
      <Snackbar
        visible={Boolean(error)}
        onDismiss={dismissError}
        action={{ label: 'OK', onPress: dismissError }}
      >
        {error ?? ''}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  header: { gap: 8, paddingTop: 12, paddingBottom: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
    gap: 8,
  },
  summary: { flexShrink: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chips: { gap: 8 },
  list: { paddingHorizontal: 16, paddingBottom: 96 },
  emptyList: { flexGrow: 1 },
  separator: { height: 12 },
  sectionTitle: { paddingTop: 12, paddingBottom: 8 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: { textAlign: 'center', marginTop: 8 },
  emptySubtitle: { textAlign: 'center', marginBottom: 8 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
