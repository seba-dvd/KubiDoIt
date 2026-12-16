import { normalizeInviteCode } from '../groups';
import type { Group, GroupMember } from '../types';
import type { KubiClient } from './tasks';

/** The user's groups (RLS returns only those they are a member of), by name. */
export async function listGroups(client: KubiClient): Promise<Group[]> {
  const { data, error } = await client.from('groups').select('*').order('name');
  if (error) throw error;
  return data as Group[];
}

/**
 * Creates a group with the signed-in user as owner and returns it, invite code included.
 * Validate the name first with validateGroupName().
 */
export async function createGroup(client: KubiClient, name: string): Promise<Group> {
  const { data, error } = await client.rpc('create_group', { p_name: name.trim() });
  if (error) throw error;
  return data as Group;
}

/**
 * Joins the group with this invite code and returns its ID. Joining a group you are
 * already in changes nothing. A wrong code throws `invalid_invite_code`
 * (describeGroupError turns it into a message).
 */
export async function joinGroup(client: KubiClient, inviteCode: string): Promise<string> {
  const { data, error } = await client.rpc('join_group', {
    p_invite_code: normalizeInviteCode(inviteCode),
  });
  if (error) throw error;
  return data as string;
}

/** Members of a group with their display names: the owner first, then by joining date. */
export async function listGroupMembers(
  client: KubiClient,
  groupId: string,
): Promise<GroupMember[]> {
  const { data, error } = await client
    .from('group_members')
    .select('group_id, user_id, role, joined_at, profile:profiles(display_name, email)')
    .eq('group_id', groupId)
    .order('role', { ascending: false }) // 'owner' > 'member'
    .order('joined_at');
  if (error) throw error;
  return data as GroupMember[];
}

/**
 * Removes a member: a member removing themselves leaves the group; the owner may remove
 * anyone but themselves (to leave, the owner deletes the group). RLS refuses anything else
 * by touching 0 rows, so this throws when nothing was removed.
 */
export async function removeGroupMember(
  client: KubiClient,
  groupId: string,
  userId: string,
): Promise<void> {
  const { data, error } = await client
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .select('user_id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('not_removed');
}

/** The signed-in user leaves the group (owners delete it instead, with deleteGroup). */
export function leaveGroup(client: KubiClient, groupId: string, myUserId: string): Promise<void> {
  return removeGroupMember(client, groupId, myUserId);
}

/** Deletes a group (owner only). Its tasks stay with their authors, as personal tasks. */
export async function deleteGroup(client: KubiClient, groupId: string): Promise<void> {
  const { error } = await client.from('groups').delete().eq('id', groupId);
  if (error) throw error;
}
