import { describe, expect, it } from 'vitest';

import { getPendingReminder } from './reminders';
import type { ManualStatus, Task } from './types';

const now = new Date('2026-11-29T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;

const task = (
  dueInHours: number,
  isCritical = true,
  manualStatus: ManualStatus | null = null,
): Task => ({
  id: 't',
  user_id: 'u',
  category_id: null,
  title: 'Temă',
  description: null,
  due_at: new Date(now.getTime() + dueInHours * HOUR).toISOString(),
  manual_status: manualStatus,
  is_critical: isCritical,
  completed_at: null,
  created_at: now.toISOString(),
  updated_at: now.toISOString(),
});

describe('getPendingReminder', () => {
  it('one hour before the deadline, for a critical task', () => {
    expect(getPendingReminder(task(3), now)).toEqual(new Date(now.getTime() + 2 * HOUR));
  });

  it('none for a task that is not critical', () => {
    expect(getPendingReminder(task(3, false), now)).toBeNull();
  });

  it('none for a task marked Complet or Anulat', () => {
    expect(getPendingReminder(task(3, true, 'completed'), now)).toBeNull();
    expect(getPendingReminder(task(3, true, 'canceled'), now)).toBeNull();
  });

  it('none once the deadline has passed', () => {
    expect(getPendingReminder(task(-0.5), now)).toBeNull();
  });

  it('right away when less than an hour is left', () => {
    expect(getPendingReminder(task(0.5), now)).toEqual(now);
  });
});
