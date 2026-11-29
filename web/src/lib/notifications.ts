import { formatDue, type Task } from '@kubidoit/shared';

/** What the browser allows: `granted`, `denied`, `default` (not asked yet) or `unsupported`. */
export type ReminderPermission = NotificationPermission | 'unsupported';

export function getReminderPermission(): ReminderPermission {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

/** Asks for the permission only if it was never asked. Browsers require a click to ask. */
export async function askReminderPermission(): Promise<ReminderPermission> {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

/** The reminder of a critical task (R6), as a browser notification. */
export function showReminder(task: Task): void {
  if (getReminderPermission() !== 'granted') return;
  try {
    const notification = new Notification(`KubiDoIt: ${task.title}`, {
      body: `Activitate critică. Termen: ${formatDue(task.due_at)}.`,
      tag: `reminder-${task.id}`,
      icon: '/favicon.svg',
    });
    // A click brings the app to the front.
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // Some mobile browsers only allow notifications from a service worker: no reminder there.
  }
}
