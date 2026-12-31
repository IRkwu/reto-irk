import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n";
import { restoreFocus } from "../../utils/focus.js";
import Button from "./Button.jsx";

export default function DialogActions({
  busy = false,
  danger = false,
  disabled = false,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  children,
}) {
  const { t } = useI18n();
  const pressedRef = useRef(null);

  useEffect(() => {
    if (!busy) {
      restoreFocus(pressedRef.current);
    }
  }, [busy]);

  function rememberPressed(event) {
    pressedRef.current = event.target.closest("button");
  }

  return (
    <div className="actions" onClickCapture={rememberPressed}>
      {children}
      <Button disabled={busy} onClick={onCancel}>
        {cancelLabel || t("common.cancel")}
      </Button>
      <Button
        type={onConfirm ? "button" : "submit"}
        variant={danger ? "danger" : "primary"}
        disabled={busy || disabled}
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
    </div>
  );
}
