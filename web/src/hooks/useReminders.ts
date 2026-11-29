import { getPendingReminder, type Task } from '@kubidoit/shared';
import { useEffect, useRef } from 'react';

import { showReminder } from '../lib/notifications';

/** The longest wait `setTimeout` allows (about 24.8 days). */
const MAX_DELAY = 2 ** 31 - 1;

/**
 * Shows the notification of each critical task at its reminder time, while the app is open (R6).
 * It runs again whenever the list changes, so completing, cancelling, deleting or reactivating
 * a task, or changing its deadline, cancels or moves its reminder.
 */
export function useReminders(tasks: Task[]): void {
  // Reminders already shown in this tab, so that a later change does not show them again.
  const shown = useRef(new Set<string>());

  useEffect(() => {
    const now = new Date();
    const timers = tasks.flatMap((task) => {
      const at = getPendingReminder(task, now);
      const key = `${task.id}@${task.due_at}`;
      if (!at || shown.current.has(key)) return [];
      const delay = at.getTime() - now.getTime();
      if (delay > MAX_DELAY) return [];
      return [
        setTimeout(() => {
          shown.current.add(key);
          showReminder(task);
        }, delay),
      ];
    });
    // The old timers go away before the new ones are set: this is the rescheduling.
    return () => timers.forEach(clearTimeout);
  }, [tasks]);
}
