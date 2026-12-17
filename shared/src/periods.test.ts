import { describe, expect, it } from 'vitest';

import {
  filterByPeriod,
  formatPeriod,
  formatPeriodTotal,
  getPeriodDays,
  getPeriodStats,
  romanianDay,
} from './periods';
import type { Task } from './types';

const task = (id: string, due_at: string): Task => ({
  id,
  user_id: 'u',
  category_id: null,
  title: id,
  description: null,
  due_at,
  manual_status: null,
  is_critical: false,
  completed_at: null,
  created_at: '2026-11-01T10:00:00.000Z',
  updated_at: '2026-11-01T10:00:00.000Z',
});

describe('romanianDay', () => {
  it('uses the Romanian calendar day, not the UTC one', () => {
    // 22:30 UTC on Sunday is already 00:30 on Monday in Romania (winter time, UTC+2).
    expect(romanianDay(new Date('2026-11-29T22:30:00Z'))).toBe('2026-11-30');
    // Summer time (UTC+3): 21:30 UTC is 00:30 the next day.
    expect(romanianDay(new Date('2026-07-05T21:30:00Z'))).toBe('2026-07-06');
  });
});

describe('getPeriodDays', () => {
  it('today: the same day', () => {
    expect(getPeriodDays('today', new Date('2026-12-02T13:00:00Z'))).toEqual({
      first: '2026-12-02',
      last: '2026-12-02',
    });
  });

  it('the week runs from Monday to Sunday, also across months', () => {
    expect(getPeriodDays('week', new Date('2026-12-02T13:00:00Z'))).toEqual({
      first: '2026-11-30',
      last: '2026-12-06',
    });
  });

  it('Sunday evening still belongs to the week that ends then; Monday at 00:30 starts a new one', () => {
    expect(getPeriodDays('week', new Date('2026-11-29T21:30:00Z')).first).toBe('2026-11-23');
    expect(getPeriodDays('week', new Date('2026-11-29T22:30:00Z')).first).toBe('2026-11-30');
  });

  it('the week of the change to winter time (25 October 2026) has 7 days', () => {
    expect(getPeriodDays('week', new Date('2026-10-25T12:00:00Z'))).toEqual({
      first: '2026-10-19',
      last: '2026-10-25',
    });
  });
});

describe('filterByPeriod', () => {
  const now = new Date('2026-12-02T13:00:00Z'); // Wednesday
  const tasks = [
    task('yesterday', '2026-12-01T10:00:00Z'),
    task('today-late', '2026-12-02T21:30:00Z'), // 23:30 in Romania, still today
    task('tomorrow-early', '2026-12-02T22:30:00Z'), // 00:30 on Thursday in Romania
    task('sunday', '2026-12-06T20:00:00Z'),
    task('next-monday', '2026-12-07T08:00:00Z'),
  ];

  it('today: only the deadlines of the Romanian day', () => {
    expect(filterByPeriod(tasks, 'today', now).map((t) => t.id)).toEqual(['today-late']);
  });

  it('this week: Monday to Sunday', () => {
    expect(filterByPeriod(tasks, 'week', now).map((t) => t.id)).toEqual([
      'yesterday',
      'today-late',
      'tomorrow-early',
      'sunday',
    ]);
  });
});

describe('formatPeriod', () => {
  it('a day, a week in one month, a week across months or years', () => {
    expect(formatPeriod('today', new Date('2026-11-29T10:00:00Z'))).toBe('29 noiembrie 2026');
    expect(formatPeriod('week', new Date('2026-11-25T10:00:00Z'))).toBe('23–29 noiembrie 2026');
    expect(formatPeriod('week', new Date('2026-12-02T10:00:00Z'))).toBe(
      '30 noiembrie – 6 decembrie 2026',
    );
    expect(formatPeriod('week', new Date('2026-12-30T10:00:00Z'))).toBe(
      '28 decembrie 2026 – 3 ianuarie 2027',
    );
  });
});

describe('getPeriodStats', () => {
  const now = new Date('2026-12-02T13:00:00Z'); // Wednesday, 15:00 in Romania
  const tasks: Task[] = [
    {
      ...task('done-today', '2026-12-02T08:00:00Z'),
      manual_status: 'completed',
      completed_at: '2026-12-02T09:00:00Z',
    },
    task('later-today', '2026-12-02T18:00:00Z'),
    task('overdue-monday', '2026-11-30T08:00:00Z'),
    { ...task('canceled-friday', '2026-12-04T08:00:00Z'), manual_status: 'canceled' },
    {
      ...task('done-monday-due-next-week', '2026-12-08T08:00:00Z'),
      manual_status: 'completed',
      completed_at: '2026-11-30T10:00:00Z',
    },
  ];

  it('today: the tasks due today, and what was finished today', () => {
    expect(getPeriodStats(tasks, 'today', now)).toEqual({
      completed: 1,
      total: 2,
      counts: { overdue: 0, upcoming: 1, completed: 1, canceled: 0 },
      rate: 0.5,
    });
  });

  it('this week: the tasks due this week; finished ones count even if due later', () => {
    expect(getPeriodStats(tasks, 'week', now)).toEqual({
      completed: 2,
      total: 4,
      counts: { overdue: 1, upcoming: 1, completed: 1, canceled: 1 },
      rate: 1 / 3,
    });
  });

  it('no rate when the period has nothing left to do', () => {
    expect(getPeriodStats([], 'today', now).rate).toBeNull();
  });
});

describe('formatPeriodTotal', () => {
  it('writes the „Total” line with the Romanian plural', () => {
    expect(formatPeriodTotal(1, 'today')).toBe('Total: 1 activitate cu termen azi.');
    expect(formatPeriodTotal(5, 'week')).toBe(
      'Total: 5 activități cu termen în această săptămână.',
    );
    expect(formatPeriodTotal(20, 'week')).toBe(
      'Total: 20 de activități cu termen în această săptămână.',
    );
  });
});
