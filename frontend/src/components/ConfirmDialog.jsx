import { useEffect, useId, useRef } from 'react';

// Diálogo de confirmación basado en <dialog> nativo:
// atrapa el foco, se cierra con Escape y es accesible por teclado.
const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Volver',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const ref = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(e) => {
        e.preventDefault();
        if (!loading) onCancel();
      }}
    >
      <h2 id={titleId} className="dialog-title">{title}</h2>
      <div id={messageId} className="dialog-message">{message}</div>
      <div className="dialog-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? 'Procesando...' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
