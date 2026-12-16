import 'expo-sqlite/localStorage/install';

import { formatDue, getPendingReminder, type Task } from '@kubidoit/shared';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** The Android channel of the reminders (R6); the user can change its sound in the phone's settings. */
const CHANNEL_ID = 'reminders';

/** What the phone allows: `granted`, `denied`, `undetermined` (not asked yet) or `unsupported` (web). */
export type ReminderPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const isSupported = Platform.OS !== 'web';

// With the app open, a reminder still shows as a banner (otherwise Android hides it).
if (isSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Android 8+ needs a channel, and Android 13+ asks for the permission only after one exists. */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Remindere',
    description: 'Notificare cu o oră înainte de termenul unei activități critice.',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function getReminderPermission(): Promise<ReminderPermission> {
  if (!isSupported) return 'unsupported';
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

/** Asks for the permission only if it was never asked; otherwise returns the current answer. */
export async function askReminderPermission(): Promise<ReminderPermission> {
  if (!isSupported) return 'unsupported';
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.status !== 'undetermined' || !current.canAskAgain) return current.status;
  // iOS: banner and sound, no number on the app icon (Android ignores these options).
  const { status } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return status;
}

/** Reminders already scheduled or shown on this phone (`id@due_at`), kept between app starts. */
const HANDLED_KEY = 'kubidoit.reminders.handled';

function readHandled(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(HANDLED_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

function writeHandled(keys: Set<string>): void {
  localStorage.setItem(HANDLED_KEY, JSON.stringify([...keys]));
}

/** iOS keeps at most 64 scheduled notifications per app and drops the rest; only the nearest go. */
const MAX_SCHEDULED = 64;

let queue: Promise<void> = Promise.resolve();

/**
 * Brings the phone's scheduled reminders in line with `tasks` (R6).
 * Every reminder is cancelled and the pending ones are scheduled again, so editing, completing,
 * cancelling or deleting a task moves or removes its reminder. Scheduled reminders are shown by
 * Android / iOS even when the app is closed.
 * A reminder whose moment has passed (a task added less than an hour before its deadline)
 * is shown right away, only once.
 */
export function syncReminders(tasks: Task[]): Promise<void> {
  // One sync at a time: a quick second change waits for the first instead of mixing with it.
  queue = queue.then(() => sync(tasks)).catch(() => undefined);
  return queue;
}

async function sync(tasks: Task[]): Promise<void> {
  if (!isSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if ((await getReminderPermission()) !== 'granted') return;
  await ensureChannel();

  const now = new Date();
  const handled = readHandled();
  const stillHandled = new Set<string>();
  const reminders: { task: Task; key: string; at: Date; isLate: boolean }[] = [];

  for (const task of tasks) {
    const at = getPendingReminder(task, now);
    const key = `${task.id}@${task.due_at}`;
    // Kept while the task exists, so completing and reactivating it does not show it twice.
    if (handled.has(key)) stillHandled.add(key);
    if (!at) continue;

    const isLate = at.getTime() <= now.getTime();
    // Already shown (or scheduled before its moment passed): not again.
    if (isLate && handled.has(key)) continue;

    reminders.push({ task, key, at, isLate });
  }

  reminders.sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const { task, key, at, isLate } of reminders.slice(0, MAX_SCHEDULED)) {
    await Notifications.scheduleNotificationAsync({
      identifier: `reminder-${task.id}`,
      content: {
        title: `KubiDoIt: ${task.title}`,
        body: `Activitate critică. Termen: ${formatDue(task.due_at)}.`,
        // iOS plays no sound unless asked; on Android the channel decides.
        sound: 'default',
      },
      trigger: isLate
        ? Platform.OS === 'android'
          ? { channelId: CHANNEL_ID }
          : null
        : {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: CHANNEL_ID,
          },
    });
    stillHandled.add(key);
  }

  // Keys of deleted tasks (or of an old deadline) are dropped.
  writeHandled(stillHandled);
}
