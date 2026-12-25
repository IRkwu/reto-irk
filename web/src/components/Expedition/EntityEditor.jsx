import { useState } from "react";
import { useI18n } from "../../i18n";
import { shouldConfirmDangerousActions } from "../../utils/settings";
import { useNotifications } from "../Notifications";
import ConfirmPanel from "./ConfirmPanel.jsx";
import EntityDialog from "./EntityDialog.jsx";

const ACTIVATE = { method: "activate", done: "activated", failed: "statusError" };

const DEACTIVATE = {
  method: "deactivate",
  label: "common.deactivate",
  title: "deactivateTitle",
  message: "deactivateMessage",
  done: "deactivated",
  failed: "statusError",
};

const DELETE = {
  method: "remove",
  label: "common.delete",
  title: "deleteTitle",
  message: "deleteMessage",
  done: "deleted",
  failed: "deleteError",
};

export default function EntityEditor({
  service,
  texts,
  rejectionStatus,
  toPayload,
  afterChange,
  onSaved,
  onDeleted,
  ...dialog
}) {
  const { t } = useI18n();
  const { success } = useNotifications();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const { entity } = dialog;
  const text = (key, values) => t(`${texts}.${key}`, values);
  const errorContent = error ? (
    <>
      {error.message}
      {error.hint ? (
        <>
          <br />
          {error.hint}
        </>
      ) : null}
    </>
  ) : null;

  async function submitChange(change, failedKey, rejectionHint) {
    setBusy(true);
    setError(null);

    try {
      await change();
    } catch (err) {
      setError({
        message: err.message || text(failedKey),
        hint: err.status === rejectionStatus ? rejectionHint : null,
      });
      setBusy(false);
    }
  }

  function save(values) {
    const payload = toPayload(values);

    submitChange(async () => {
      const saved = entity
        ? await service.update(entity.id, payload)
        : await service.create(payload);
      afterChange?.();
      success(text(entity ? "updated" : "created"));
      onSaved(saved);
    }, "saveError");
  }

  function perform(action) {
    const hint = action === DELETE && entity.is_active ? text("deactivateInstead") : null;

    submitChange(
      async () => {
        const saved = await service[action.method](entity.id);
        afterChange?.();
        success(text(action.done));
        if (action === DELETE) {
          onDeleted();
        } else {
          onSaved(saved);
        }
      },
      action.failed,
      hint
    );
  }

  function request(action) {
    if (shouldConfirmDangerousActions()) {
      setError(null);
      setConfirmation(action);
      return;
    }

    perform(action);
  }

  function cancelConfirmation() {
    setConfirmation(null);
    setError(null);
  }

  function toggleActive() {
    if (entity.is_active) {
      request(DEACTIVATE);
    } else {
      perform(ACTIVATE);
    }
  }

  return (
    <>
      {confirmation ? (
        <ConfirmPanel
          open
          title={text(confirmation.title)}
          message={text(confirmation.message, { name: entity.name })}
          confirmLabel={t(confirmation.label)}
          danger
          busy={busy}
          error={errorContent}
          onConfirm={() => perform(confirmation)}
          onCancel={cancelConfirmation}
        />
      ) : null}
      <EntityDialog
        {...dialog}
        open
        title={text(entity ? "formEditTitle" : "formCreateTitle")}
        busy={busy}
        error={confirmation ? null : errorContent}
        onSubmit={save}
        onToggleActive={toggleActive}
        onDelete={() => request(DELETE)}
      />
    </>
  );
}
