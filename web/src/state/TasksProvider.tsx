import {
  createCategory,
  createLocalCategory,
  createLocalTask,
  createMockCategories,
  createMockTasks,
  createTask,
  deleteCategory,
  deleteTask,
  listCategories,
  listTasks,
  setTaskStatus as saveTaskStatus,
  subscribeToTasks,
  tasksReducer,
  type Category,
} from '@kubidoit/shared';
import { useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuth } from './auth-context';
import { TasksContext, type TasksContextValue, type TasksLoadStatus } from './tasks-context';

const CHECK_CONNECTION = 'Verifică conexiunea și încearcă din nou.';

const byName = (a: Category, b: Category) => a.name.localeCompare(b.name, 'ro');

/**
 * The tasks and categories of the app.
 * Signed in: the ones of that account, from Supabase through `shared/src/api` (RLS keeps them private).
 * Demo mode (no web/.env): mock data that lives only in memory.
 */
export function TasksProvider({ children }: { children: ReactNode }) {
  const { session, isDemo } = useAuth();
  const userId = session?.user.id ?? null;
  const [tasks, dispatch] = useReducer(tasksReducer, undefined, () =>
    isSupabaseConfigured ? [] : createMockTasks(),
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    isSupabaseConfigured ? [] : createMockCategories(),
  );
  // Whose tasks are in `tasks`, and whether loading them failed.
  const [loaded, setLoaded] = useState<{ userId: string; failed: boolean } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloads, setReloads] = useState(0);

  // Load the tasks and categories at sign-in (and on „Reîncearcă”).
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    Promise.all([listTasks(supabase), listCategories(supabase)]).then(
      ([taskRows, categoryRows]) => {
        if (cancelled) return;
        dispatch({ type: 'replaced', tasks: taskRows });
        setCategories([...categoryRows].sort(byName));
        setLoaded({ userId, failed: false });
      },
      () => {
        if (!cancelled) setLoaded({ userId, failed: true });
      },
    );
    // A newer load (or sign-out) wins over an older answer.
    return () => {
      cancelled = true;
    };
  }, [userId, reloads]);

  // R5: changes made on another device (or tab) arrive through Supabase Realtime.
  // Our own changes come back too; `upserted` and `removed` are idempotent, so nothing doubles.
  useEffect(() => {
    if (!supabase || !userId) return;
    return subscribeToTasks(supabase, dispatch);
  }, [userId]);

  let status: TasksLoadStatus = 'ready';
  if (!isDemo && userId) {
    if (loaded?.userId !== userId) status = 'loading';
    else if (loaded.failed) status = 'error';
  }

  const value = useMemo<TasksContextValue>(() => {
    /** Runs a change in Supabase; on failure shows `message` and resolves to `false`. */
    async function save(message: string, change: () => Promise<void>): Promise<boolean> {
      try {
        await change();
        setActionError(null);
        return true;
      } catch {
        setActionError(`${message} ${CHECK_CONNECTION}`);
        return false;
      }
    }

    /** The tasks of a deleted category stay, without a category (`on delete set null`). */
    function dropCategory(id: string) {
      setCategories((list) => list.filter((category) => category.id !== id));
      dispatch({
        type: 'replaced',
        tasks: tasks.map((task) =>
          task.category_id === id ? { ...task, category_id: null } : task,
        ),
      });
    }

    const ready = isDemo || status === 'ready';
    return {
      // Signed out (or another account still loading): never show someone else's data.
      tasks: ready ? tasks : [],
      categories: ready ? categories : [],
      status,
      error:
        status === 'error' ? `Nu am putut încărca activitățile. ${CHECK_CONNECTION}` : actionError,
      reload: () => {
        setLoaded(null);
        setReloads((count) => count + 1);
      },
      // Joining, leaving or deleting a group changes which tasks the user can see (R8).
      refresh: async () => {
        if (!supabase || !userId) return;
        try {
          const [taskRows, categoryRows] = await Promise.all([
            listTasks(supabase),
            listCategories(supabase),
          ]);
          dispatch({ type: 'replaced', tasks: taskRows });
          setCategories([...categoryRows].sort(byName));
        } catch {
          setActionError(`Nu am putut reîncărca activitățile. ${CHECK_CONNECTION}`);
        }
      },
      dismissError: () => setActionError(null),

      addTask: async (input) => {
        if (!supabase) {
          dispatch({ type: 'added', task: createLocalTask(input, new Date()) });
          return true;
        }
        const client = supabase;
        return save('Activitatea nu a putut fi salvată.', async () => {
          dispatch({ type: 'upserted', task: await createTask(client, input) });
        });
      },

      removeTask: async (id) => {
        if (!supabase) {
          dispatch({ type: 'removed', id });
          return true;
        }
        const client = supabase;
        return save('Activitatea nu a putut fi ștearsă.', async () => {
          await deleteTask(client, id);
          dispatch({ type: 'removed', id });
        });
      },

      setTaskStatus: async (id, manualStatus) => {
        if (!supabase) {
          dispatch({
            type: 'statusChanged',
            id,
            status: manualStatus,
            at: new Date().toISOString(),
          });
          return true;
        }
        const client = supabase;
        return save('Statusul nu a putut fi schimbat.', async () => {
          // The database sets completed_at and updated_at; the answer is the saved row.
          dispatch({ type: 'upserted', task: await saveTaskStatus(client, id, manualStatus) });
        });
      },

      addCategory: async (name) => {
        if (!supabase) {
          setCategories((list) => [...list, createLocalCategory(name, new Date())].sort(byName));
          return true;
        }
        const client = supabase;
        return save('Categoria nu a putut fi salvată.', async () => {
          const category = await createCategory(client, { name });
          setCategories((list) => [...list, category].sort(byName));
        });
      },

      removeCategory: async (id) => {
        if (!supabase) {
          dropCategory(id);
          return true;
        }
        const client = supabase;
        return save('Categoria nu a putut fi ștearsă.', async () => {
          await deleteCategory(client, id);
          dropCategory(id);
        });
      },
    };
  }, [tasks, categories, status, actionError, isDemo, userId]);

  return <TasksContext value={value}>{children}</TasksContext>;
}
