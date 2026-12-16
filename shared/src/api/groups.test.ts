import { describe, expect, it } from 'vitest';

import { fakeClient } from './fake-client';
import {
  createGroup,
  deleteGroup,
  joinGroup,
  leaveGroup,
  listGroupMembers,
  listGroups,
  removeGroupMember,
} from './groups';
import { createTask } from './tasks';

const group = {
  id: 'g1',
  name: 'Proiect SOPM',
  owner_id: 'u-a',
  invite_code: '0A1B2C3D4E',
  created_at: '2026-12-09T10:00:00.000Z',
};

describe('listGroups', () => {
  it('reads the groups by name', async () => {
    const { client, calls } = fakeClient({ data: [group], error: null });
    await expect(listGroups(client)).resolves.toEqual([group]);
    expect(calls).toEqual([
      ['from', ['groups']],
      ['select', ['*']],
      ['order', ['name']],
    ]);
  });
});

describe('createGroup', () => {
  it('calls create_group with the trimmed name and returns the group', async () => {
    const { client, calls } = fakeClient({ data: group, error: null });
    await expect(createGroup(client, '  Proiect SOPM ')).resolves.toEqual(group);
    expect(calls).toEqual([['rpc', ['create_group', { p_name: 'Proiect SOPM' }]]]);
  });

  it('throws the error from Supabase', async () => {
    const { client } = fakeClient({ data: null, error: new Error('boom') });
    await expect(createGroup(client, 'X')).rejects.toThrow('boom');
  });
});

describe('joinGroup', () => {
  it('sends the code normalized (no spaces, upper case) and returns the group ID', async () => {
    const { client, calls } = fakeClient({ data: 'g1', error: null });
    await expect(joinGroup(client, ' 0a1b2 c3d4e ')).resolves.toBe('g1');
    expect(calls).toEqual([['rpc', ['join_group', { p_invite_code: '0A1B2C3D4E' }]]]);
  });

  it('throws invalid_invite_code for a wrong code', async () => {
    const error = { code: 'P0002', message: 'invalid_invite_code' };
    const { client } = fakeClient({ data: null, error });
    await expect(joinGroup(client, '0000000000')).rejects.toBe(error);
  });
});

describe('listGroupMembers', () => {
  it('reads the members of one group with their profiles, owner first', async () => {
    const { client, calls } = fakeClient({ data: [], error: null });
    await listGroupMembers(client, 'g1');
    expect(calls).toEqual([
      ['from', ['group_members']],
      ['select', ['group_id, user_id, role, joined_at, profile:profiles(display_name, email)']],
      ['eq', ['group_id', 'g1']],
      ['order', ['role', { ascending: false }]],
      ['order', ['joined_at']],
    ]);
  });
});

describe('removeGroupMember / leaveGroup', () => {
  it('deletes exactly that membership', async () => {
    const { client, calls } = fakeClient({ data: [{ user_id: 'u-b' }], error: null });
    await leaveGroup(client, 'g1', 'u-b');
    expect(calls).toEqual([
      ['from', ['group_members']],
      ['delete', []],
      ['eq', ['group_id', 'g1']],
      ['eq', ['user_id', 'u-b']],
      ['select', ['user_id']],
    ]);
  });

  it('throws when RLS removed nothing (e.g. the owner trying to leave)', async () => {
    const { client } = fakeClient({ data: [], error: null });
    await expect(removeGroupMember(client, 'g1', 'u-a')).rejects.toThrow('not_removed');
  });
});

describe('deleteGroup', () => {
  it('deletes the group with the given ID', async () => {
    const { client, calls } = fakeClient({ data: null, error: null });
    await deleteGroup(client, 'g1');
    expect(calls).toEqual([
      ['from', ['groups']],
      ['delete', []],
      ['eq', ['id', 'g1']],
    ]);
  });
});

describe('createTask in a group', () => {
  it('sends group_id only when a group is chosen', async () => {
    const due = '2026-12-10T10:00:00.000Z';
    const { client, calls } = fakeClient({ data: {}, error: null });
    await createTask(client, { title: 'Prezentare', due_at: due, group_id: 'g1' });
    await createTask(client, { title: 'Personală', due_at: due, group_id: null });
    expect(calls).toContainEqual([
      'insert',
      [{ title: 'Prezentare', due_at: due, group_id: 'g1' }],
    ]);
    expect(calls).toContainEqual(['insert', [{ title: 'Personală', due_at: due }]]);
  });
});
