import Dialog from "./Dialog.jsx";
import DialogActions from "./DialogActions.jsx";
import FormError from "./FormError.jsx";

export default function ConfirmPanel({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  busy = false,
  error,
  danger = false,
  onConfirm,
  onCancel,
  children,
}) {
  return (
    <Dialog open={open} title={title} busy={busy} onClose={onCancel}>
      {children}
      <p>{message}</p>
      <FormError>{error}</FormError>
      <DialogActions
        busy={busy}
        danger={danger}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    </Dialog>
  );
}
