import { useState } from "react";
import Button from "../../components/Expedition/Button.jsx";
import Dialog from "../../components/Expedition/Dialog.jsx";
import { useI18n } from "../../i18n";

export default function RenameDialog({ name, onSave, onClose }) {
  const { t } = useI18n();
  const [value, setValue] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const nextName = value.trim();

    if (!nextName) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSave(nextName);
      onClose();
    } catch (err) {
      setError(err.message || t("editor.renameError"));
      setSaving(false);
    }
  }

  return (
    <Dialog open title={t("play.rename")} busy={saving} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          {t("challenges.modal.name")}
          <input
            name="name"
            required
            maxLength={55}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        {error ? (
          <p className="zoneIssue" role="alert">
            {error}
          </p>
        ) : null}
        <div className="actions">
          <Button disabled={saving} onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {t("common.save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
