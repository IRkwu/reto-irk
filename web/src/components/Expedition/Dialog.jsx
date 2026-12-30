import { useId, useLayoutEffect, useRef } from "react";
import { useI18n } from "../../i18n";
import { hideKeyboard, restoreFocus } from "../../utils/focus.js";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

function isOutside(event) {
  const box = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
}

export default function Dialog({
  open,
  title,
  className,
  busy = false,
  dismissible = false,
  bare = false,
  onClose,
  children,
}) {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    if (!open) {
      return undefined;
    }

    const dialog = dialogRef.current;
    hideKeyboard();
    const previousFocus = document.activeElement;
    dialog.showModal();

    return () => {
      dialog.close();
      previousFocus?.focus?.({ preventScroll: true });
      queueMicrotask(() => restoreFocus(previousFocus));
    };
  }, [open]);

  if (!open) {
    return null;
  }

  function handleCancel(event) {
    if (event.target !== event.currentTarget) {
      return;
    }
    event.preventDefault();
    if (!busy) {
      onClose();
    }
  }

  function handleNativeClose(event) {
    if (event.target !== event.currentTarget || event.currentTarget.open) {
      return;
    }
    if (busy) {
      event.currentTarget.showModal();
      return;
    }
    onClose();
  }

  function handleClick(event) {
    if (dismissible && !busy && event.target === event.currentTarget && isOutside(event)) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={className}
      aria-labelledby={bare ? undefined : titleId}
      aria-label={bare ? title : undefined}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onClick={handleClick}
    >
      {bare ? null : (
        <div className="dialogHead">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="square"
            disabled={busy}
            aria-label={t("common.close")}
            onClick={onClose}
          >
            <ExpeditionIcon name="close" />
          </button>
        </div>
      )}
      {children}
    </dialog>
  );
}
