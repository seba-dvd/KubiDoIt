import {
  createLocalTask,
  createMockTasks,
  createTask,
  deleteTask,
  listTasks,
  setTaskStatus as saveTaskStatus,
  subscribeToTasks,
  tasksReducer,
} from '@kubidoit/shared';
import { useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuth } from './auth-context';
import { TasksContext, type TasksContextValue, type TasksLoadStatus } from './tasks-context';

const CHECK_CONNECTION = 'Verifică conexiunea și încearcă din nou.';

/**
 * The tasks of the app.
 * Signed in: the ones of that account, from Supabase through `shared/src/api` (RLS keeps them private).
 * Demo mode (no mobile/.env): mock data that lives only in memory.
 */
export function TasksProvider({ children }: { children: ReactNode }) {
  const { session, isDemo } = useAuth();
  const userId = session?.user.id ?? null;

  const [tasks, dispatch] = useReducer(tasksReducer, undefined, () =>
    isSupabaseConfigured ? [] : createMockTasks(),
  );
  // Whose tasks are in `tasks`, and whether loading them failed.
  const [loaded, setLoaded] = useState<{ userId: string; failed: boolean } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloads, setReloads] = useState(0);

  // Load tasks at sign-in (and on „Reîncearcă”).
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;

    listTasks(supabase).then(
      (taskRows) => {
        if (cancelled) return;
        dispatch({ type: 'replaced', tasks: taskRows });
        setLoaded({ userId, failed: false });
      },
      () => {
        if (!cancelled) setLoaded({ userId, failed: true });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [userId, reloads]);

  // R5: changes made on the web (or another phone) arrive through Supabase Realtime.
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

    const ready = isDemo || status === 'ready';

    return {
      // Signed out (or another account still loading): never show someone else's data.
      tasks: ready ? tasks : [],
      status,
      refreshing,
      error:
        status === 'error' ? `Nu am putut încărca activitățile. ${CHECK_CONNECTION}` : actionError,
      reload: () => {
        setActionError(null);
        setLoaded(null);
        setReloads((count) => count + 1);
      },
      refresh: async () => {
        if (!supabase || !userId) return;
        setRefreshing(true);
        try {
          const taskRows = await listTasks(supabase);
          dispatch({ type: 'replaced', tasks: taskRows });
          setLoaded({ userId, failed: false });
          setActionError(null);
        } catch {
          setActionError(`Nu am putut actualiza activitățile. ${CHECK_CONNECTION}`);
        } finally {
          setRefreshing(false);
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
          dispatch({ type: 'upserted', task: await saveTaskStatus(client, id, manualStatus) });
        });
      },
    };
  }, [tasks, status, refreshing, actionError, isDemo, userId]);

  return <TasksContext value={value}>{children}</TasksContext>;
}
