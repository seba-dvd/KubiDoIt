import { DELETE_CONFIRM } from '@kubidoit/shared';
import { useEffect, useRef } from 'react';

interface ConfirmDeleteDialogProps {
  taskTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteDialog({ taskTitle, onConfirm, onCancel }: ConfirmDeleteDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="card confirm-dialog"
      role="alertdialog"
      aria-labelledby="confirm-delete-title"
      aria-describedby="confirm-delete-message"
      onCancel={onCancel}
    >
      <h2 id="confirm-delete-title">{DELETE_CONFIRM.title}</h2>
      <p id="confirm-delete-message">{DELETE_CONFIRM.message(taskTitle)}</p>
      <div className="confirm-dialog__actions">
        <button type="button" className="btn" autoFocus onClick={onCancel}>
          {DELETE_CONFIRM.cancel}
        </button>
        <button type="button" className="btn btn--danger" onClick={onConfirm}>
          {DELETE_CONFIRM.confirm}
        </button>
      </div>
    </dialog>
  );
}
