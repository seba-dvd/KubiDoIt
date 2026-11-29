import { CATEGORY_NAME_MAX_LENGTH, validateCategoryName } from '@kubidoit/shared';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useTasks } from '../state/tasks-context';

interface CategoryDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * „Categorie nouă” (wireframe 04): name of a new personal category, and the list of
 * the user's own categories, each with × to delete it. Predefined ones cannot be deleted.
 */
export function CategoryDialog({ open, onClose }: CategoryDialogProps) {
  const { categories, addCategory, removeCategory } = useTasks();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const own = categories.filter((category) => category.user_id !== null);

  // The native <dialog> keeps the focus inside it and closes with Esc.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function close() {
    setName('');
    setError('');
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateCategoryName(name, categories);
    if (!result.ok) {
      setError(result.error);
      inputRef.current?.focus();
      return;
    }
    setSaving(true);
    const saved = await addCategory(result.value);
    setSaving(false);
    if (saved) close();
    else setError('Categoria nu a putut fi salvată. Verifică conexiunea și încearcă din nou.');
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="category-dialog-title"
      onClose={close}
    >
      <form className="stack" onSubmit={handleSubmit} noValidate>
        <h2 id="category-dialog-title">Categorie nouă</h2>
        <div className="field">
          <label htmlFor="category-name">Nume</label>
          <input
            ref={inputRef}
            id="category-name"
            className="input"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ex. Sport"
            maxLength={CATEGORY_NAME_MAX_LENGTH}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'category-name-error' : undefined}
          />
          {error && (
            <span id="category-name-error" className="field-error">
              {error}
            </span>
          )}
        </div>
        {own.length > 0 && (
          <div className="stack dialog__own">
            <p className="muted">Categoriile tale (poți șterge cu ×):</p>
            <div className="filters">
              {own.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="filter"
                  aria-label={`Șterge categoria ${category.name}`}
                  onClick={() => void removeCategory(category.id)}
                >
                  {category.name} <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="dialog__actions">
          <button type="button" className="btn" onClick={close}>
            Renunță
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            Salvează
          </button>
        </div>
      </form>
    </dialog>
  );
}
