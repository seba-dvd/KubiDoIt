import { computeStatus, type Category, type Task } from '@kubidoit/shared';

import { TaskItem } from './TaskItem';

interface TaskListProps {
  tasks: Task[];
  now: Date;
  /** To show each task's category label. */
  categories: Category[];
}

/** The empty states live in `TasksEmptyState`; this component only renders a non-empty list. */
export function TaskList({ tasks, now, categories }: TaskListProps) {
  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          status={computeStatus(task, now)}
          category={categories.find((category) => category.id === task.category_id) ?? null}
        />
      ))}
    </ul>
  );
}
