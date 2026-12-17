import {
  allowedCategoriesForTask,
  TITLE_MAX_LENGTH,
  toDateTimeLocalValue,
  tomorrowAtNoon,
  validateNewTask,
  type NewTaskErrors,
} from '@kubidoit/shared';
import { useRef, useState, type FormEvent, type RefObject } from 'react';
import { useSearchParams } from 'react-router';

import {
  askReminderPermission,
  getReminderPermission,
  type ReminderPermission,
} from '../lib/notifications';
import { useGroups } from '../state/groups-context';
import { useTasks } from '../state/tasks-context';

interface TaskFormProps {
  /** The title field, so the page can move the focus to it (e.g. from the empty state). */
  titleInputRef: RefObject<HTMLInputElement | null>;
}

export function TaskForm({ titleInputRef }: TaskFormProps) {
  const { addTask, categories } = useTasks();
  const { groups } = useGroups();
  const [searchParams] = useSearchParams();
  // Opened from „Grupuri” → „Adaugă” (/tasks?grup=…): that group is already chosen.
  const groupFromLink = searchParams.get('grup') ?? '';
  const dueInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  /** `''` means „Fără categorie”. */
  const [categoryId, setCategoryId] = useState('');
  /** `''` means a personal task (R8). */
  const [groupId, setGroupId] = useState(groupFromLink);
  // A group task only takes the predefined categories (the database refuses the others).
  const choosableCategories = allowedCategoriesForTask(categories, groupId);

  function handleGroupChange(next: string) {
    setGroupId(next);
    if (!allowedCategoriesForTask(categories, next).some((c) => c.id === categoryId)) {
      setCategoryId('');
    }
  }
  const [critical, setCritical] = useState(false);
  const [permission, setPermission] = useState<ReminderPermission>(getReminderPermission);
  const [due, setDue] = useState(() => toDateTimeLocalValue(tomorrowAtNoon()));
  const [errors, setErrors] = useState<NewTaskErrors>({});
  const [saving, setSaving] = useState(false);

  async function handleCriticalChange(checked: boolean) {
    setCritical(checked);
    // The first time „Critic” is turned on, the browser asks for notifications (it needs a click).
    if (checked) setPermission(await askReminderPermission());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateNewTask({ title, due_at: due });
    if (!result.ok) {
      setErrors(result.errors);
      // The first field with an error gets the focus, so its message is read right away.
      (result.errors.title ? titleInputRef : dueInputRef).current?.focus();
      return;
    }
    setSaving(true);
    // A group left meanwhile, or a category deleted meanwhile, is not sent.
    const group = groups.some((g) => g.id === groupId) ? groupId : null;
    const category = allowedCategoriesForTask(categories, group).some((c) => c.id === categoryId)
      ? categoryId
      : null;
    const saved = await addTask({
      ...result.value,
      category_id: category,
      is_critical: critical,
      group_id: group,
    });
    setSaving(false);
    // Not saved (e.g. no connection): keep what was typed; the page shows the error.
    if (!saved) return;
    setTitle('');
    setCritical(false);
    setDue(toDateTimeLocalValue(tomorrowAtNoon()));
    setErrors({});
  }

  return (
    <form
      className={groups.length > 0 ? 'card task-form task-form--groups' : 'card task-form'}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="field task-form__title">
        <label htmlFor="task-title">Activitate nouă</label>
        <input
          ref={titleInputRef}
          id="task-title"
          className="input"
          // Coming from „Grupuri” → „Adaugă”: straight to the title.
          autoFocus={groupFromLink !== ''}
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ce ai de făcut?"
          maxLength={TITLE_MAX_LENGTH}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
        />
        {errors.title && (
          <span id="task-title-error" className="field-error">
            {errors.title}
          </span>
        )}
      </div>
      <div className="field">
        <label htmlFor="task-category">Categorie</label>
        <select
          id="task-category"
          className="input"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">Fără categorie</option>
          {choosableCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      {groups.length > 0 && (
        <div className="field">
          <label htmlFor="task-group">Grup</label>
          <select
            id="task-group"
            className="input"
            value={groupId}
            onChange={(event) => handleGroupChange(event.target.value)}
          >
            <option value="">Personală</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="task-due">Termen</label>
        <input
          ref={dueInputRef}
          id="task-due"
          className="input"
          type="datetime-local"
          required
          value={due}
          onChange={(event) => setDue(event.target.value)}
          aria-invalid={Boolean(errors.due_at)}
          aria-describedby={errors.due_at ? 'task-due-error' : undefined}
        />
        {errors.due_at && (
          <span id="task-due-error" className="field-error">
            {errors.due_at}
          </span>
        )}
      </div>
      <button type="submit" className="btn btn--primary task-form__submit" disabled={saving}>
        Adaugă
      </button>
      <div className="task-form__critical">
        <label className="switch">
          <input
            type="checkbox"
            role="switch"
            checked={critical}
            onChange={(event) => void handleCriticalChange(event.target.checked)}
            aria-describedby="task-critical-hint"
          />
          Critic
        </label>
        <span
          id="task-critical-hint"
          className={
            critical && permission !== 'granted' && permission !== 'default'
              ? 'field-error'
              : 'muted'
          }
        >
          {criticalHint(critical, permission)}
        </span>
      </div>
    </form>
  );
}

/** Under „Critic”: what the reminder does, or why it will not appear. */
function criticalHint(critical: boolean, permission: ReminderPermission): string {
  if (critical && permission === 'denied') {
    return 'Notificările sunt blocate pentru acest site, așa că nu vei primi remindere. Le poți permite din setările site-ului (iconița de lângă adresă).';
  }
  if (critical && permission === 'unsupported') {
    return 'Browserul nu suportă notificări, așa că nu vei primi remindere.';
  }
  return 'Primești o notificare cu o oră înainte de termen, cât timp aplicația e deschisă.';
}
