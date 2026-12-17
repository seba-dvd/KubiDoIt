import {
  formatDue,
  STATUS_COLORS,
  type Category,
  type Task,
  type TaskStatus,
} from '@kubidoit/shared';

import { useTasks } from '../state/tasks-context';
import { StatusBadge } from './StatusBadge';
import { useState } from 'react';
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog';
interface TaskItemProps {
  task: Task;
  status: TaskStatus;
  /** The task's category, shown as a label under the deadline (as on mobile). */
  category: Category | null;
  /** For a group task (R8): its group, e.g. „Familia” or „Maria · Familia”, shown as a label. */
  groupLabel?: string | null;
}

export function TaskItem({ task, status, category, groupLabel = null }: TaskItemProps) {
  const { removeTask, setTaskStatus } = useTasks();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isClosed = status === 'completed' || status === 'canceled';

  return (
    <li
      className={`card task${isClosed ? ' task--closed' : ''}`}
      style={{ borderLeftColor: STATUS_COLORS[status] }}
    >
      <div className="task__body">
        <p className="task__title">{task.title}</p>
        <p className="task__due muted">
          Termen: <time dateTime={task.due_at}>{formatDue(task.due_at)}</time>
        </p>
        {(category || task.is_critical || groupLabel) && (
          <div className="task__tags">
            {task.is_critical && <span className="critical-tag">Critic</span>}
            {groupLabel && <span className="group-tag">{groupLabel}</span>}
            {category && <span className="category-tag">{category.name}</span>}
          </div>
        )}
      </div>
      <StatusBadge status={status} />
      <div className="task__actions">
        {task.manual_status === null ? (
          <>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => setTaskStatus(task.id, 'completed')}
            >
              Complet
            </button>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => setTaskStatus(task.id, 'canceled')}
            >
              Anulează
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn--small"
            onClick={() => setTaskStatus(task.id, null)}
          >
            Reactivează
          </button>
        )}
        <button
          type="button"
          className="btn btn--small btn--danger"
          onClick={() => setConfirmingDelete(true)}
        >
          Șterge
        </button>
      </div>
      {confirmingDelete && (
        <ConfirmDeleteDialog
          taskTitle={task.title}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => removeTask(task.id)}
        />
      )}
    </li>
  );
}
