import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n";
import { restoreFocus } from "../../utils/focus.js";
import Button from "./Button.jsx";
import Dialog from "./Dialog.jsx";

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
  const { t } = useI18n();
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!busy) {
      restoreFocus(confirmRef.current);
    }
  }, [busy]);

  return (
    <Dialog open={open} title={title} busy={busy} onClose={onCancel}>
      {children}
      <p>{message}</p>
      {error ? (
        <p className="zoneIssue" role="alert">
          {error}
        </p>
      ) : null}
      <div className="actions">
        {cancelLabel === null ? null : (
          <Button disabled={busy} onClick={onCancel}>
            {cancelLabel || t("common.cancel")}
          </Button>
        )}
        <Button
          ref={confirmRef}
          variant={danger ? "danger" : "primary"}
          disabled={busy}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
