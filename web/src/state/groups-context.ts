import type { Group, GroupMember } from '@kubidoit/shared';
import { createContext, useContext } from 'react';

/** `loading` while the list comes from Supabase, `error` if that failed. */
export type GroupsLoadStatus = 'loading' | 'ready' | 'error';

/** The result of an action: `null` on success, otherwise a Romanian message for the user. */
export type GroupActionError = string | null;

/** The same shape as on mobile (`mobile/state/groups-context.ts`). */
export interface GroupsContextValue {
  /** The groups the user is a member of, by name. Empty in demo mode. */
  groups: Group[];
  status: GroupsLoadStatus;
  /** `false` in demo mode: groups need an account (R8). */
  available: boolean;
  /** Loads the list again (after a failed load, or on „Reîncarcă”). */
  reload: () => Promise<void>;
  /** Expects a name already checked with `validateGroupName`. Resolves to the new group's ID. */
  createGroup: (name: string) => Promise<{ id: string } | { error: string }>;
  /** Expects a code already checked with `validateInviteCode`. Resolves to the group's ID. */
  joinGroup: (code: string) => Promise<{ id: string } | { error: string }>;
  /** Members first by role (owner first), then by joining date. Throws a message on failure. */
  listMembers: (groupId: string) => Promise<GroupMember[]>;
  /** The owner removes someone else from the group. */
  removeMember: (groupId: string, userId: string) => Promise<GroupActionError>;
  /** A member leaves the group; its tasks are then no longer visible to them. */
  leaveGroup: (groupId: string) => Promise<GroupActionError>;
  /** The owner deletes the group; its tasks stay with their authors, as personal tasks. */
  deleteGroup: (groupId: string) => Promise<GroupActionError>;
}

export const GroupsContext = createContext<GroupsContextValue | null>(null);

export function useGroups(): GroupsContextValue {
  const value = useContext(GroupsContext);
  if (!value) throw new Error('useGroups() must be used inside <GroupsProvider>');
  return value;
}
