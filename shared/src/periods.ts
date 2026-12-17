import { countLabel } from './format';
import {
  completionRate,
  countByStatus,
  getCompletedThisWeekCount,
  getCompletedTodayCount,
} from './stats';
import type { Task, TaskStatus } from './types';

/** The period chosen on the Statistici page (R7). */
export type StatsPeriod = 'today' | 'week';

export const STATS_PERIOD_LABELS: Record<StatsPeriod, string> = {
  today: 'Azi',
  week: 'Săptămâna aceasta',
};

/** Title of the completed counter, per period. */
export const STATS_COMPLETED_LABELS: Record<StatsPeriod, string> = {
  today: 'Finalizate azi',
  week: 'Finalizate săptămâna aceasta',
};

const TIME_ZONE = 'Europe/Bucharest';

// 'en-CA' writes dates as YYYY-MM-DD, which also sort correctly as text.
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar day in Romania, as 'YYYY-MM-DD' (a deadline at 00:30 in Brașov is that day, not the day before in UTC). */
export function romanianDay(date: Date): string {
  return dayFormat.format(date);
}

/** Moves a 'YYYY-MM-DD' day by whole days (calendar days, so summer / winter time changes do not matter). */
function addDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + days)).toISOString().slice(0, 10);
}

/** First and last day of the period, in Romania. The week is Monday–Sunday. */
export function getPeriodDays(period: StatsPeriod, now: Date): { first: string; last: string } {
  const today = romanianDay(now);
  if (period === 'today') return { first: today, last: today };
  const [year, month, date] = today.split('-').map(Number);
  const weekday = (new Date(Date.UTC(year, month - 1, date)).getUTCDay() + 6) % 7; // 0 = Monday
  return { first: addDays(today, -weekday), last: addDays(today, 6 - weekday) };
}

/** The tasks whose deadline falls in the period. */
export function filterByPeriod(tasks: readonly Task[], period: StatsPeriod, now: Date): Task[] {
  const { first, last } = getPeriodDays(period, now);
  return tasks.filter((task) => {
    const day = romanianDay(new Date(task.due_at));
    return day >= first && day <= last;
  });
}

const partsOf = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  const at = new Date(Date.UTC(year, month - 1, date, 12));
  return {
    year,
    date,
    month: new Intl.DateTimeFormat('ro-RO', { month: 'long', timeZone: 'UTC' }).format(at),
  };
};

/** „29 noiembrie 2026”, „23–29 noiembrie 2026” or „30 noiembrie – 6 decembrie 2026”. */
export function formatPeriod(period: StatsPeriod, now: Date): string {
  const { first, last } = getPeriodDays(period, now);
  const a = partsOf(first);
  const b = partsOf(last);
  if (first === last) return `${a.date} ${a.month} ${a.year}`;
  if (a.year !== b.year) return `${a.date} ${a.month} ${a.year} – ${b.date} ${b.month} ${b.year}`;
  if (a.month !== b.month) return `${a.date} ${a.month} – ${b.date} ${b.month} ${b.year}`;
  return `${a.date}–${b.date} ${b.month} ${b.year}`;
}

/** Everything the Statistici page shows for a period, so web and mobile show the same numbers. */
export interface PeriodStats {
  /** Tasks marked Complet in the period (the M4.1 counters). */
  completed: number;
  /** Tasks whose deadline falls in the period. */
  total: number;
  /** Those tasks, per status. */
  counts: Record<TaskStatus, number>;
  /** Share of those tasks that are complete, canceled ones left out; `null` if none is left to do. */
  rate: number | null;
}

export function getPeriodStats(
  tasks: readonly Task[],
  period: StatsPeriod,
  now: Date,
): PeriodStats {
  const inPeriod = filterByPeriod(tasks, period, now);
  return {
    completed:
      period === 'today'
        ? getCompletedTodayCount(tasks, now)
        : getCompletedThisWeekCount(tasks, now),
    total: inPeriod.length,
    counts: countByStatus(inPeriod, now),
    rate: completionRate(inPeriod, now),
  };
}

/** „Total: 5 activități cu termen în această săptămână.” */
export function formatPeriodTotal(total: number, period: StatsPeriod): string {
  const due = period === 'today' ? 'azi' : 'în această săptămână';
  return `Total: ${countLabel(total, 'activitate', 'activități')} cu termen ${due}.`;
}
