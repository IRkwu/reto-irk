import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n";
import { restoreFocus } from "../../utils/focus.js";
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
          <button type="button" disabled={busy} onClick={onCancel}>
            {cancelLabel || t("common.cancel")}
          </button>
        )}
        <button
          ref={confirmRef}
          type="button"
          className={danger ? "removeConfirm" : "primary"}
          disabled={busy}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
