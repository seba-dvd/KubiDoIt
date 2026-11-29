import { getReminderTime } from './stats';
import type { Task } from './types';

/**
 * When to show the reminder of a task (R6), or `null` if there is none to show:
 * only for critical tasks that are not Complet / Anulat and whose deadline has not passed.
 * Normally one hour before the deadline (`getReminderTime`); if that moment has already
 * passed, for example a task added 30 minutes before its deadline, right away (`now`).
 */
export function getPendingReminder(task: Task, now: Date): Date | null {
  const reminder = getReminderTime(task);
  if (!reminder || task.manual_status !== null) return null;
  if (new Date(task.due_at).getTime() <= now.getTime()) return null;
  return reminder.getTime() > now.getTime() ? reminder : now;
}
