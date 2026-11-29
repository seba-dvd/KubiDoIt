import {
  computeStatus,
  countByStatus,
  filterByCategory,
  groupByCategory,
  NO_CATEGORY_LABEL,
  sortTasksForDisplay,
} from '@kubidoit/shared';
import { useRef, useState } from 'react';

import { CategoryDialog } from '../components/CategoryDialog';
import { CategoryFilter } from '../components/CategoryFilter';
import { ErrorBanner } from '../components/ErrorBanner';
import { StatusFilter, type StatusFilterValue } from '../components/StatusFilter';
import { TaskForm } from '../components/TaskForm';
import { TaskList } from '../components/TaskList';
import { TasksEmptyState } from '../components/TasksEmptyState';
import { useNow } from '../hooks/useNow';
import { useTasks } from '../state/tasks-context';

export function TasksPage() {
  const { tasks, categories, status, error, reload, dismissError } = useTasks();
  const now = useNow();
  const [filter, setFilter] = useState<StatusFilterValue>('all');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [grouped, setGrouped] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // A deleted category no longer filters anything.
  const selected = selectedCategories.filter((id) => categories.some((c) => c.id === id));
  // Category filter first, then status: the status counts follow the chosen categories.
  const inCategories = filterByCategory(sortTasksForDisplay(tasks, now), selected);
  const visible = inCategories.filter(
    (task) => filter === 'all' || computeStatus(task, now) === filter,
  );

  return (
    <section className="page stack">
      <h1>Activități</h1>
      <TaskForm titleInputRef={titleInputRef} />
      {status === 'loading' && (
        <p className="muted" role="status">
          Se încarcă activitățile…
        </p>
      )}
      {status === 'error' && error && (
        <ErrorBanner message={error} actionLabel="Reîncearcă" onAction={reload} />
      )}
      {status === 'ready' && (
        <>
          {error && <ErrorBanner message={error} actionLabel="Închide" onAction={dismissError} />}
          <CategoryFilter
            categories={categories}
            selected={selected}
            onChange={setSelectedCategories}
            grouped={grouped}
            onGroupedChange={setGrouped}
            onNewCategory={() => setDialogOpen(true)}
            visibleCount={visible.length}
          />
          <StatusFilter
            value={filter}
            onChange={setFilter}
            counts={countByStatus(inCategories, now)}
            total={inCategories.length}
          />
          {visible.length === 0 ? (
            <TasksEmptyState
              hasTasks={tasks.length > 0}
              filter={filter}
              categoryFiltered={selected.length > 0}
              onAddTask={() => titleInputRef.current?.focus()}
            />
          ) : grouped ? (
            // One section per category, in the order of the list; „Fără categorie” last.
            groupByCategory(visible, categories).map((group) => (
              <section key={group.category?.id ?? 'none'} className="task-group">
                <h2 className="task-group__title">
                  {group.category?.name ?? NO_CATEGORY_LABEL} ({group.tasks.length})
                </h2>
                <TaskList tasks={group.tasks} now={now} categories={categories} />
              </section>
            ))
          ) : (
            <TaskList tasks={visible} now={now} categories={categories} />
          )}
        </>
      )}
      <CategoryDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
