import type { Task } from '@kubidoit/shared';
import { useEffect } from 'react';

import { syncReminders } from '@/lib/notifications';

/**
 * Keeps the phone's reminders for critical tasks (R6) in line with the list.
 * It runs again whenever the list changes (add, complete, cancel, reactivate, delete, a change
 * from the web through Realtime), so the reminder moves or goes away with the task.
 * `null` leaves the scheduled reminders as they are (the list is loading or failed to load);
 * `[]` (signed out) removes them all.
 */
export function useReminders(tasks: Task[] | null): void {
  useEffect(() => {
    if (tasks) void syncReminders(tasks);
  }, [tasks]);
}
