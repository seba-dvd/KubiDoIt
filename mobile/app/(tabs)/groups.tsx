import { computeStatus, sortTasksForDisplay, type Group, type GroupMember } from '@kubidoit/shared';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Avatar,
  Button,
  Dialog,
  Divider,
  Icon,
  IconButton,
  List,
  Menu,
  Portal,
  Snackbar,
  Surface,
  Text,
  useTheme,
} from 'react-native-paper';

import { GroupDialog, type GroupDialogMode } from '@/components/GroupDialog';
import { TaskCard } from '@/components/TaskCard';
import { useNow } from '@/hooks/useNow';
import { useAuth } from '@/state/auth-context';
import { useGroups } from '@/state/groups-context';
import { useTasks } from '@/state/tasks-context';

/** An action that asks first: leave the group, delete it, or remove a member. */
type Confirm = { kind: 'leave' } | { kind: 'delete' } | { kind: 'remove'; member: GroupMember };

/** The members of one group; while another group's are kept, the chosen one's are loading. */
interface LoadedMembers {
  groupId: string;
  list: GroupMember[];
  error: string | null;
}

function memberName(member: GroupMember): string {
  return member.profile?.display_name || member.profile?.email || 'Membru';
}

/** The message sent with „Trimite”: whoever gets it types the code in „Intră cu un cod”. */
function inviteMessage(group: Group): string {
  return `Intră în grupul „${group.name}” din KubiDoIt: Grupuri → Intră cu un cod → ${group.invite_code}`;
}

function confirmText(confirm: Confirm, group: Group) {
  switch (confirm.kind) {
    case 'leave':
      return {
        title: 'Părăsești grupul?',
        message: `Nu vei mai vedea activitățile grupului „${group.name}”. Poți reveni cu codul de invitație.`,
        action: 'Părăsește',
      };
    case 'delete':
      return {
        title: 'Ștergi grupul?',
        message: `Grupul „${group.name}” dispare pentru toți membrii. Activitățile lui rămân la cei care le-au creat, ca activități personale.`,
        action: 'Șterge',
      };
    case 'remove':
      return {
        title: 'Scoți membrul?',
        message: `${memberName(confirm.member)} nu va mai vedea activitățile grupului „${group.name}”.`,
        action: 'Scoate',
      };
  }
}

/** „Grupuri” (R8, wireframe 05): the group, its invite code, its members and its tasks. */
export default function GroupsScreen() {
  const theme = useTheme();
  const now = useNow();
  const { session } = useAuth();
  const myId = session?.user.id ?? null;
  const { groups, status, available, reload, listMembers, removeMember, leaveGroup, deleteGroup } =
    useGroups();
  const { tasks, categories, refresh: refreshTasks } = useTasks();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<GroupDialogMode | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [members, setMembers] = useState<LoadedMembers | null>(null);
  const [memberReloads, setMemberReloads] = useState(0);

  // The chosen group, or the first one (also after the chosen one was left or deleted).
  const group = groups.find((item) => item.id === selectedId) ?? groups[0] ?? null;
  const groupId = group?.id ?? null;

  useEffect(() => {
    if (!groupId) return;
    let cancelled = false;
    listMembers(groupId).then(
      (list) => {
        if (!cancelled) setMembers({ groupId, list, error: null });
      },
      (error: Error) => {
        if (!cancelled) setMembers({ groupId, list: [], error: error.message });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [groupId, listMembers, memberReloads]);

  if (!available) {
    return (
      <View style={styles.centered}>
        <Icon source="account-group-outline" size={56} color={theme.colors.outline} />
        <Text variant="titleMedium" style={styles.centerText}>
          Grupurile au nevoie de un cont
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
        >
          Aplicația rulează în modul demo, cu date locale. Grupurile funcționează după configurarea
          Supabase.
        </Text>
      </View>
    );
  }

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
        <Text variant="titleMedium" style={styles.centerText}>
          Eroare la încărcare
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
        >
          Nu am putut încărca grupurile. Verifică conexiunea și încearcă din nou.
        </Text>
        <Button mode="contained" icon="refresh" onPress={() => void reload()}>
          Reîncearcă
        </Button>
      </View>
    );
  }

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([reload(), refreshTasks()]);
    setMemberReloads((count) => count + 1);
    setRefreshing(false);
  }

  async function runConfirm() {
    if (!confirm || !group) return;
    setBusy(true);
    let error: string | null;
    if (confirm.kind === 'remove') error = await removeMember(group.id, confirm.member.user_id);
    else if (confirm.kind === 'leave') error = await leaveGroup(group.id);
    else error = await deleteGroup(group.id);
    setBusy(false);
    setConfirm(null);

    if (error) setMessage(error);
    else if (confirm.kind === 'remove') setMemberReloads((count) => count + 1);
    else {
      setSelectedId(null);
      setMessage(
        confirm.kind === 'leave'
          ? `Ai părăsit grupul „${group.name}”.`
          : `Grupul „${group.name}” a fost șters.`,
      );
    }
  }

  const dialogs = (
    <>
      <GroupDialog
        mode={dialog}
        onDismiss={() => setDialog(null)}
        onDone={(id) => {
          setDialog(null);
          setSelectedId(id);
        }}
      />
      <Portal>
        <Dialog visible={confirm !== null} onDismiss={() => !busy && setConfirm(null)}>
          {confirm && group && (
            <>
              <Dialog.Title>{confirmText(confirm, group).title}</Dialog.Title>
              <Dialog.Content>
                <Text variant="bodyMedium">{confirmText(confirm, group).message}</Text>
              </Dialog.Content>
              <Dialog.Actions>
                <Button disabled={busy} onPress={() => setConfirm(null)}>
                  Renunță
                </Button>
                <Button
                  textColor={theme.colors.error}
                  loading={busy}
                  disabled={busy}
                  onPress={() => {
                    void runConfirm();
                  }}
                >
                  {confirmText(confirm, group).action}
                </Button>
              </Dialog.Actions>
            </>
          )}
        </Dialog>
      </Portal>
      <Snackbar
        visible={message !== null}
        onDismiss={() => setMessage(null)}
        action={{ label: 'OK', onPress: () => setMessage(null) }}
      >
        {message ?? ''}
      </Snackbar>
    </>
  );

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => {
        void onRefresh();
      }}
    />
  );

  if (!group) {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.centered} refreshControl={refreshControl}>
          <Icon source="account-group-outline" size={56} color={theme.colors.outline} />
          <Text variant="titleMedium" style={styles.centerText}>
            Nu ești în niciun grup
          </Text>
          <Text
            variant="bodyMedium"
            style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
          >
            Creează un grup și trimite codul de invitație celor cu care împarți activitățile, sau
            intră într-un grup cu un cod primit.
          </Text>
          <Button mode="contained" icon="plus" onPress={() => setDialog('create')}>
            Grup nou
          </Button>
          <Button mode="outlined" icon="login" onPress={() => setDialog('join')}>
            Intră cu un cod
          </Button>
        </ScrollView>
        {dialogs}
      </View>
    );
  }

  const isOwner = group.owner_id === myId;
  // `null` while the chosen group's members are loading.
  const loadedMembers = members?.groupId === group.id ? members : null;
  const names = new Map(loadedMembers?.list.map((m) => [m.user_id, memberName(m)]));
  const groupTasks = sortTasksForDisplay(
    tasks.filter((task) => task.group_id === group.id),
    now,
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={refreshControl}>
        <Menu
          visible={menuOpen}
          onDismiss={() => setMenuOpen(false)}
          anchor={
            <Button
              mode="outlined"
              icon="chevron-down"
              contentStyle={styles.pickerContent}
              labelStyle={styles.pickerLabel}
              onPress={() => setMenuOpen(true)}
              accessibilityLabel={`Grupul ${group.name}. Alege alt grup`}
            >
              {group.name}
            </Button>
          }
        >
          {groups.map((item) => (
            <Menu.Item
              key={item.id}
              leadingIcon={item.id === group.id ? 'check' : 'account-group-outline'}
              title={item.name}
              onPress={() => {
                setMenuOpen(false);
                setSelectedId(item.id);
              }}
            />
          ))}
          <Divider />
          <Menu.Item
            leadingIcon="plus"
            title="Grup nou"
            onPress={() => {
              setMenuOpen(false);
              setDialog('create');
            }}
          />
          <Menu.Item
            leadingIcon="login"
            title="Intră cu un cod"
            onPress={() => {
              setMenuOpen(false);
              setDialog('join');
            }}
          />
        </Menu>

        <Text variant="titleSmall" style={styles.sectionTitle}>
          Cod de invitație
        </Text>
        <Surface mode="flat" elevation={1} style={styles.codeBox}>
          <Text variant="titleMedium" style={styles.code} selectable>
            {group.invite_code}
          </Text>
          <Button
            mode="contained-tonal"
            icon="share-variant"
            onPress={() => {
              void Share.share({ message: inviteMessage(group) });
            }}
          >
            Trimite
          </Button>
        </Surface>

        <Text variant="titleSmall" style={styles.sectionTitle}>
          Membri{loadedMembers && !loadedMembers.error ? ` · ${loadedMembers.list.length}` : ''}
        </Text>
        {!loadedMembers && <ActivityIndicator style={styles.spinner} />}
        {loadedMembers?.error && (
          <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
            {loadedMembers.error}
          </Text>
        )}
        {loadedMembers?.list.map((member) => {
          const name = memberName(member);
          const isMe = member.user_id === myId;
          return (
            <List.Item
              key={member.user_id}
              title={isMe ? `${name} (tu)` : name}
              style={styles.member}
              left={() => <Avatar.Text size={36} label={name.charAt(0).toUpperCase()} />}
              right={() => (
                <View style={styles.memberRight}>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {member.role === 'owner' ? 'Administrator' : 'Membru'}
                  </Text>
                  {isOwner && !isMe && (
                    <IconButton
                      icon="account-remove-outline"
                      size={20}
                      accessibilityLabel={`Scoate-l pe ${name} din grup`}
                      onPress={() => setConfirm({ kind: 'remove', member })}
                    />
                  )}
                </View>
              )}
            />
          );
        })}

        <View style={styles.row}>
          <Text variant="titleSmall">Activități comune</Text>
          <Button
            compact
            icon="plus"
            onPress={() => router.push(`/add-task?groupId=${group.id}` as never)}
          >
            Adaugă
          </Button>
        </View>
        {groupTasks.length === 0 ? (
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Nicio activitate în grup încă. Ce adaugi aici văd toți membrii.
          </Text>
        ) : (
          groupTasks.map((task) => {
            const author = names.get(task.user_id);
            return (
              <TaskCard
                key={task.id}
                task={task}
                status={computeStatus(task, now)}
                category={categories.find((c) => c.id === task.category_id) ?? null}
                groupLabel={author ? `${author} · ${group.name}` : group.name}
              />
            );
          })
        )}

        <Button
          mode="outlined"
          icon={isOwner ? 'delete-outline' : 'exit-run'}
          textColor={theme.colors.error}
          style={styles.dangerButton}
          onPress={() => setConfirm({ kind: isOwner ? 'delete' : 'leave' })}
        >
          {isOwner ? 'Șterge grupul' : 'Părăsește grupul'}
        </Button>
      </ScrollView>
      {dialogs}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  centerText: { textAlign: 'center' },
  content: { padding: 16, gap: 8, paddingBottom: 32 },
  pickerContent: { flexDirection: 'row-reverse', justifyContent: 'space-between', height: 48 },
  pickerLabel: { fontSize: 16 },
  sectionTitle: { marginTop: 12 },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
  },
  code: {
    letterSpacing: 2,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
  spinner: { alignSelf: 'flex-start', marginVertical: 8 },
  member: { paddingVertical: 2, paddingLeft: 0 },
  memberRight: { flexDirection: 'row', alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  dangerButton: { marginTop: 24 },
});
