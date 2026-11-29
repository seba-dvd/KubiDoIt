import { DEMO_USER_ID } from './local-task';
import type { Category, ManualStatus, Task } from './types';

/** Ids of the predefined categories, the same as in the database (supabase/migrations). */
export const PREDEFINED_CATEGORY_IDS = {
  work: '00000000-0000-4000-8000-000000000001',
  school: '00000000-0000-4000-8000-000000000002',
  gym: '00000000-0000-4000-8000-000000000003',
} as const;

/** The predefined categories (R4), for demo mode: the same rows the database starts with. */
export function createMockCategories(): Category[] {
  const created_at = '2026-10-14T12:00:00.000Z';
  return [
    {
      id: PREDEFINED_CATEGORY_IDS.work,
      user_id: null,
      name: 'Muncă',
      color: '#1E88E5',
      created_at,
    },
    { id: PREDEFINED_CATEGORY_IDS.gym, user_id: null, name: 'Sală', color: '#43A047', created_at },
    {
      id: PREDEFINED_CATEGORY_IDS.school,
      user_id: null,
      name: 'Școală',
      color: '#8E24AA',
      created_at,
    },
  ];
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * Demo data with deadlines relative to `now`, so every one of the 4 statuses
 * is always on screen, whatever the current date.
 */
export function createMockTasks(now: Date = new Date()): Task[] {
  const at = (offset: number) => new Date(now.getTime() + offset).toISOString();

  const mock = (
    id: string,
    title: string,
    dueOffset: number,
    manualStatus: ManualStatus | null = null,
    categoryId: string | null = null,
  ): Task => ({
    id,
    user_id: DEMO_USER_ID,
    category_id: categoryId,
    title,
    description: null,
    due_at: at(dueOffset),
    manual_status: manualStatus,
    is_critical: false,
    completed_at: manualStatus === 'completed' ? at(-2 * HOUR) : null,
    created_at: at(-3 * DAY),
    updated_at: at(-2 * HOUR),
  });

  return [
    mock('mock-1', 'Predă tema la laborator', -1 * DAY, null, PREDEFINED_CATEGORY_IDS.school),
    mock('mock-2', 'Antrenament la sală', 3 * HOUR, null, PREDEFINED_CATEGORY_IDS.gym),
    mock(
      'mock-3',
      'Pregătește prezentarea pentru ședința de proiect',
      3 * DAY,
      null,
      PREDEFINED_CATEGORY_IDS.work,
    ),
    mock('mock-4', 'Cumpărături pentru weekend', -4 * HOUR, 'completed'),
    mock('mock-5', 'Întâlnire amânată cu echipa', 1 * DAY, 'canceled'),
  ];
}
