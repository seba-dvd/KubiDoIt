import {
  computeStatus,
  GROUP_ROLE_LABELS,
  memberDisplayName,
  sortTasksForDisplay,
  type Group,
  type GroupMember,
} from '@kubidoit/shared';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorBanner } from '../components/ErrorBanner';
import { GroupDialog, type GroupDialogMode } from '../components/GroupDialog';
import { TaskItem } from '../components/TaskItem';
import { useNow } from '../hooks/useNow';
import { useAuth } from '../state/auth-context';
import { useGroups } from '../state/groups-context';
import { useTasks } from '../state/tasks-context';

/** An action that asks first: leave the group, delete it, or remove a member. */
type Confirm = { kind: 'leave' } | { kind: 'delete' } | { kind: 'remove'; member: GroupMember };

/** The members of one group; while another group's are kept, the chosen one's are loading. */
interface LoadedMembers {
  groupId: string;
  list: GroupMember[];
  error: string | null;
}

/** The last group looked at, so „Grupuri” opens on it again (e.g. after „+ Adaugă”). */
const LAST_GROUP_KEY = 'kubidoit:grup';

function readLastGroup(): string | null {
  try {
    return localStorage.getItem(LAST_GROUP_KEY);
  } catch {
    return null;
  }
}

function saveLastGroup(id: string | null) {
  try {
    if (id) localStorage.setItem(LAST_GROUP_KEY, id);
    else localStorage.removeItem(LAST_GROUP_KEY);
  } catch {
    // Storage blocked (e.g. private window): the page opens on the first group.
  }
}

/** The same texts as on mobile (`mobile/app/(tabs)/groups.tsx`). */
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
        message: `${memberDisplayName(confirm.member)} nu va mai vedea activitățile grupului „${group.name}”.`,
        action: 'Scoate',
      };
  }
}

/** „Grupuri” (R8): the group, its invite code, its members and its tasks, as on mobile. */
export function GroupsPage() {
  const now = useNow();
  const navigate = useNavigate();
  const { session } = useAuth();
  const myId = session?.user.id ?? null;
  const { groups, status, available, reload, listMembers, removeMember, leaveGroup, deleteGroup } =
    useGroups();
  const { tasks, categories, refresh: refreshTasks } = useTasks();

  const [selectedId, setSelectedIdState] = useState<string | null>(readLastGroup);
  const [dialog, setDialog] = useState<GroupDialogMode | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [members, setMembers] = useState<LoadedMembers | null>(null);
  const [memberReloads, setMemberReloads] = useState(0);
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // The chosen group, or the first one (also after the chosen one was left or deleted).
  const group = groups.find((item) => item.id === selectedId) ?? groups[0] ?? null;
  const groupId = group?.id ?? null;

  function setSelectedId(id: string | null) {
    setSelectedIdState(id);
    saveLastGroup(id);
  }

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

  // „Copiat ✓” goes back to „Copiază” after two seconds.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setNotice({
        text: 'Nu am putut copia codul. Selectează-l și copiază-l manual.',
        isError: true,
      });
    }
  }

  /** What the mobile app does on pull-to-refresh: groups, tasks and members again. */
  async function refreshAll() {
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

    if (error) setNotice({ text: error, isError: true });
    else if (confirm.kind === 'remove') setMemberReloads((count) => count + 1);
    else {
      setSelectedId(null);
      setNotice({
        text:
          confirm.kind === 'leave'
            ? `Ai părăsit grupul „${group.name}”.`
            : `Grupul „${group.name}” a fost șters.`,
        isError: false,
      });
    }
  }

  let content;
  if (!available) {
    content = (
      <div className="empty-state">
        <p className="empty-state__title">Grupurile au nevoie de un cont</p>
        <p className="muted">
          Aplicația rulează în modul demo, cu date locale. Grupurile funcționează după configurarea
          Supabase.
        </p>
      </div>
    );
  } else if (status === 'loading') {
    content = (
      <p className="muted" role="status">
        Se încarcă grupurile…
      </p>
    );
  } else if (status === 'error') {
    content = (
      <ErrorBanner
        message="Nu am putut încărca grupurile. Verifică conexiunea și încearcă din nou."
        actionLabel="Reîncearcă"
        onAction={() => void reload()}
      />
    );
  } else if (!group) {
    content = (
      <div className="empty-state">
        <p className="empty-state__title">Nu ești în niciun grup</p>
        <p className="muted">
          Creează un grup și trimite codul de invitație celor cu care împarți activitățile, sau
          intră într-un grup cu un cod primit.
        </p>
        <div className="empty-state__actions">
          <button type="button" className="btn btn--primary" onClick={() => setDialog('create')}>
            + Grup nou
          </button>
          <button type="button" className="btn" onClick={() => setDialog('join')}>
            Intră cu un cod
          </button>
        </div>
      </div>
    );
  } else {
    const isOwner = group.owner_id === myId;
    // `null` while the chosen group's members are loading.
    const loadedMembers = members?.groupId === group.id ? members : null;
    const names = new Map(loadedMembers?.list.map((m) => [m.user_id, memberDisplayName(m)]));
    const groupTasks = sortTasksForDisplay(
      tasks.filter((task) => task.group_id === group.id),
      now,
    );

    content = (
      <>
        <div className="group-bar">
          <div className="field group-bar__select">
            <label htmlFor="group-select">Grupul</label>
            <select
              id="group-select"
              className="input"
              value={group.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {groups.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div className="group-bar__actions">
            <button type="button" className="btn" onClick={() => setDialog('create')}>
              + Grup nou
            </button>
            <button type="button" className="btn" onClick={() => setDialog('join')}>
              Intră cu un cod
            </button>
            <button
              type="button"
              className="btn"
              disabled={refreshing}
              onClick={() => void refreshAll()}
            >
              {refreshing ? 'Se reîncarcă…' : 'Reîncarcă'}
            </button>
          </div>
        </div>

        <section className="stack group-section" aria-labelledby="invite-title">
          <h2 id="invite-title">Cod de invitație</h2>
          <div className="card invite-code">
            <code className="invite-code__value">{group.invite_code}</code>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void copyCode(group.invite_code)}
            >
              {copied ? 'Copiat ✓' : 'Copiază'}
            </button>
          </div>
          <p className="muted">
            Trimite codul celor pe care vrei să-i adaugi. Ei îl introduc la „Intră cu un cod”.
          </p>
        </section>

        <section className="stack group-section" aria-labelledby="members-title">
          <h2 id="members-title">
            Membri{loadedMembers && !loadedMembers.error ? ` · ${loadedMembers.list.length}` : ''}
          </h2>
          {!loadedMembers && (
            <p className="muted" role="status">
              Se încarcă membrii…
            </p>
          )}
          {loadedMembers?.error && <p className="field-error">{loadedMembers.error}</p>}
          {loadedMembers && loadedMembers.list.length > 0 && (
            <ul className="member-list">
              {loadedMembers.list.map((member) => {
                const name = memberDisplayName(member);
                const isMe = member.user_id === myId;
                return (
                  <li key={member.user_id} className="member">
                    <span className="member__avatar" aria-hidden="true">
                      {name.charAt(0).toUpperCase()}
                    </span>
                    <span className="member__name">{isMe ? `${name} (tu)` : name}</span>
                    <span className="muted member__role">{GROUP_ROLE_LABELS[member.role]}</span>
                    {isOwner && !isMe && (
                      <button
                        type="button"
                        className="btn btn--small btn--danger"
                        aria-label={`Scoate-l pe ${name} din grup`}
                        onClick={() => setConfirm({ kind: 'remove', member })}
                      >
                        Scoate
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="stack group-section" aria-labelledby="group-tasks-title">
          <div className="section-row">
            <h2 id="group-tasks-title">Activități comune</h2>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => navigate(`/tasks?grup=${group.id}`)}
            >
              + Adaugă
            </button>
          </div>
          {groupTasks.length === 0 ? (
            <p className="muted">Nicio activitate în grup încă. Ce adaugi aici văd toți membrii.</p>
          ) : (
            <ul className="task-list">
              {groupTasks.map((task) => {
                const author = names.get(task.user_id);
                return (
                  <TaskItem
                    key={task.id}
                    task={task}
                    status={computeStatus(task, now)}
                    category={categories.find((c) => c.id === task.category_id) ?? null}
                    groupLabel={author ? `${author} · ${group.name}` : group.name}
                  />
                );
              })}
            </ul>
          )}
        </section>

        <div>
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => setConfirm({ kind: isOwner ? 'delete' : 'leave' })}
          >
            {isOwner ? 'Șterge grupul' : 'Părăsește grupul'}
          </button>
        </div>
      </>
    );
  }

  const asked = confirm && group ? confirmText(confirm, group) : null;

  return (
    <section className="page stack">
      <h1>Grupuri</h1>
      {notice &&
        (notice.isError ? (
          <ErrorBanner
            message={notice.text}
            actionLabel="Închide"
            onAction={() => setNotice(null)}
          />
        ) : (
          <div className="banner banner--info" role="status">
            <p>{notice.text}</p>
            <button type="button" className="btn btn--small" onClick={() => setNotice(null)}>
              OK
            </button>
          </div>
        ))}
      {content}
      <GroupDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        onDone={(id) => {
          setDialog(null);
          setSelectedId(id);
        }}
      />
      {asked && (
        <ConfirmDialog
          title={asked.title}
          message={asked.message}
          confirmLabel={asked.action}
          busy={busy}
          onConfirm={() => void runConfirm()}
          onCancel={() => setConfirm(null)}
        />
      )}
    </section>
  );
}
