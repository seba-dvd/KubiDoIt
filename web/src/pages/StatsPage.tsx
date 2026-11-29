import {
  completionRate,
  countByStatus,
  countLabel,
  filterByPeriod,
  formatPeriod,
  getCompletedThisWeekCount,
  getCompletedTodayCount,
  STATS_PERIOD_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_ORDER,
  type StatsPeriod,
} from '@kubidoit/shared';
import { useState } from 'react';

import { ErrorBanner } from '../components/ErrorBanner';
import { useNow } from '../hooks/useNow';
import { useTasks } from '../state/tasks-context';

const PERIODS: StatsPeriod[] = ['today', 'week'];

/** Statistici (R7), laid out like the mobile wireframe: period switch, completed count, rate, statuses. */
export function StatsPage() {
  const { tasks, status, error, reload } = useTasks();
  const now = useNow();
  const [period, setPeriod] = useState<StatsPeriod>('week');

  if (status !== 'ready') {
    return (
      <section className="page stack">
        <h1>Statistici</h1>
        {status === 'loading' ? (
          <p className="muted" role="status">
            Se încarcă activitățile…
          </p>
        ) : (
          error && <ErrorBanner message={error} actionLabel="Reîncearcă" onAction={reload} />
        )}
      </section>
    );
  }

  // Every number comes from @kubidoit/shared: completed counts (M4.1), then the tasks due in the period.
  const completed =
    period === 'today' ? getCompletedTodayCount(tasks, now) : getCompletedThisWeekCount(tasks, now);
  const inPeriod = filterByPeriod(tasks, period, now);
  const counts = countByStatus(inPeriod, now);
  const rate = completionRate(inPeriod, now);
  const percent = rate === null ? null : Math.round(rate * 100);

  return (
    <section className="page stack">
      <h1>Statistici</h1>

      <div className="segmented" role="group" aria-label="Perioada">
        {PERIODS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={period === option}
            onClick={() => setPeriod(option)}
          >
            {period === option && <span aria-hidden="true">✓ </span>}
            {STATS_PERIOD_LABELS[option]}
          </button>
        ))}
      </div>

      <div className="card stats-summary">
        <p className="muted">
          {period === 'today' ? 'Finalizate azi' : 'Finalizate săptămâna aceasta'}
        </p>
        <p className="stats-summary__value">{completed}</p>
        <p className="muted stats-summary__period">{formatPeriod(period, now)}</p>
      </div>

      <div className="stats-rate">
        <div className="stats-rate__row">
          <h2>Rata de finalizare</h2>
          {percent !== null && <strong>{percent}%</strong>}
        </div>
        {percent === null ? (
          <p className="muted">Nu există activități de finalizat în această perioadă.</p>
        ) : (
          <>
            <div
              className="progress"
              role="progressbar"
              aria-label="Rata de finalizare"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div className="progress__bar" style={{ width: `${percent}%` }} />
            </div>
            <p className="muted stats-rate__note">Activitățile anulate nu se iau în calcul.</p>
          </>
        )}
      </div>

      <ul className="stats-grid" aria-label="Activități pe status">
        {STATUS_ORDER.map((taskStatus) => (
          <li
            key={taskStatus}
            className="card stat"
            style={{ borderTopColor: STATUS_COLORS[taskStatus] }}
          >
            <span className="stat__value">{counts[taskStatus]}</span>
            <span className="stat__label">{STATUS_LABELS[taskStatus]}</span>
          </li>
        ))}
      </ul>
      <p className="muted">
        Total: {countLabel(inPeriod.length, 'activitate', 'activități')} cu termen{' '}
        {period === 'today' ? 'azi' : 'în această săptămână'}.
      </p>
    </section>
  );
}
