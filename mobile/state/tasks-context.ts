import type { Category, ManualStatus, NewTaskInput, Task } from '@kubidoit/shared';
import { createContext, useContext } from 'react';

/** `loading` while the list comes from Supabase, `error` if that failed. Demo mode: always `ready`. */
export type TasksLoadStatus = 'loading' | 'ready' | 'error';

export interface TasksContextValue {
  tasks: Task[];
  /** Predefined categories (Muncă, Școală, Sală) and the user's own, sorted by name. */
  categories: Category[];
  status: TasksLoadStatus;
  /** `true` while pull-to-refresh is running. */
  refreshing: boolean;
  /** Message for the last failed load or change, or `null`. */
  error: string | null;
  /** Loads the list again (after a failed load). */
  reload: () => void;
  /** Pull-to-refresh: reloads tasks in the background without hiding the current list. */
  refresh: () => Promise<void>;
  /** Hides the message of a failed change. */
  dismissError: () => void;
  /** Expects input already checked with `validateNewTask`. Resolves to `false` if it was not saved. */
  addTask: (input: NewTaskInput) => Promise<boolean>;
  removeTask: (id: string) => Promise<boolean>;
  /** `null` reactivates the task (back to overdue / upcoming). */
  setTaskStatus: (id: string, status: ManualStatus | null) => Promise<boolean>;
  /** Expects a name already checked with `validateCategoryName`. */
  addCategory: (name: string) => Promise<boolean>;
  /** Its tasks stay, without a category. */
  removeCategory: (id: string) => Promise<boolean>;
}

export const TasksContext = createContext<TasksContextValue | null>(null);

export function useTasks(): TasksContextValue {
  const value = useContext(TasksContext);
  if (!value) throw new Error('useTasks() must be used inside <TasksProvider>');
  return value;
}
