import {
  createGroup,
  deleteGroup,
  describeGroupError,
  joinGroup,
  leaveGroup,
  listGroupMembers,
  listGroups,
  removeGroupMember,
  type Group,
} from '@kubidoit/shared';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { supabase } from '../lib/supabase';
import { useAuth } from './auth-context';
import { GroupsContext, type GroupsContextValue, type GroupsLoadStatus } from './groups-context';
import { useTasks } from './tasks-context';

/** Supabase errors carry `message` and `code`; a lost connection is a plain Error. */
function toMessage(error: unknown): string {
  return describeGroupError(error as { message: string; code?: string });
}

/**
 * Members of a group. Outside the component, so it stays the same function between renders
 * and the „Grupuri” page does not load the members again on every task change.
 */
async function loadMembers(groupId: string) {
  if (!supabase) return [];
  try {
    return await listGroupMembers(supabase, groupId);
  } catch (error) {
    throw new Error(toMessage(error), { cause: error });
  }
}

/**
 * The groups of the signed-in account (R8), read through `shared/src/api/groups.ts`;
 * RLS returns only the groups the user is a member of. Demo mode has no groups.
 * The same logic as `mobile/state/GroupsProvider.tsx`. Must sit inside <TasksProvider>:
 * joining, leaving or deleting a group changes which tasks the user can see.
 */
export function GroupsProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { refresh: refreshTasks } = useTasks();
  const userId = session?.user.id ?? null;

  const [groups, setGroups] = useState<Group[]>([]);
  // Whose groups are in `groups`, and whether loading them failed.
  const [loaded, setLoaded] = useState<{ userId: string; failed: boolean } | null>(null);

  // Load the groups at sign-in.
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;

    listGroups(supabase).then(
      (rows) => {
        if (cancelled) return;
        setGroups(rows);
        setLoaded({ userId, failed: false });
      },
      () => {
        if (!cancelled) setLoaded({ userId, failed: true });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [userId]);

  let status: GroupsLoadStatus = 'ready';
  if (supabase && userId) {
    if (loaded?.userId !== userId) status = 'loading';
    else if (loaded.failed) status = 'error';
  }

  const value = useMemo<GroupsContextValue>(() => {
    const client = supabase;

    /** Reads the groups again; resolves once they are in state. */
    async function reload() {
      if (!client || !userId) return;
      try {
        setGroups(await listGroups(client));
        setLoaded({ userId, failed: false });
      } catch {
        setLoaded({ userId, failed: true });
      }
    }

    /** Runs a change, then reloads groups and tasks; resolves to an error message or `null`. */
    async function change(action: () => Promise<unknown>) {
      try {
        await action();
      } catch (error) {
        return toMessage(error);
      }
      await Promise.all([reload(), refreshTasks()]);
      return null;
    }

    return {
      // Signed out, or another account still loading: never show someone else's groups.
      groups: status === 'ready' && userId ? groups : [],
      status,
      available: client !== null,
      reload: async () => {
        // A failed load shows the loading state again while retrying.
        if (status === 'error') setLoaded(null);
        await reload();
      },

      createGroup: async (name) => {
        if (!client) return { error: 'Grupurile au nevoie de un cont.' };
        try {
          const group = await createGroup(client, name);
          await reload();
          return { id: group.id };
        } catch (error) {
          return { error: toMessage(error) };
        }
      },

      joinGroup: async (code) => {
        if (!client) return { error: 'Grupurile au nevoie de un cont.' };
        try {
          const id = await joinGroup(client, code);
          // The group's tasks become visible: load them too.
          await Promise.all([reload(), refreshTasks()]);
          return { id };
        } catch (error) {
          return { error: toMessage(error) };
        }
      },

      listMembers: loadMembers,

      removeMember: (groupId, memberId) =>
        client ? change(() => removeGroupMember(client, groupId, memberId)) : Promise.resolve(null),

      leaveGroup: (groupId) =>
        client && userId
          ? change(() => leaveGroup(client, groupId, userId))
          : Promise.resolve(null),

      deleteGroup: (groupId) =>
        client ? change(() => deleteGroup(client, groupId)) : Promise.resolve(null),
    };
  }, [groups, status, userId, refreshTasks]);

  return <GroupsContext value={value}>{children}</GroupsContext>;
}
