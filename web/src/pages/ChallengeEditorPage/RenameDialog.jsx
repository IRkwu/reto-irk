import { useState } from "react";
import Dialog from "../../components/Expedition/Dialog.jsx";
import DialogActions from "../../components/Expedition/DialogActions.jsx";
import FormError from "../../components/Expedition/FormError.jsx";
import NameField from "../../components/Expedition/NameField.jsx";
import { useI18n } from "../../i18n";

export default function RenameDialog({ name, onSave, onClose }) {
  const { t } = useI18n();
  const [value, setValue] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const nextName = value.trim();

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
        <NameField label={t("challenges.modal.name")} value={value} onChange={setValue} />
        <FormError>{error}</FormError>
        <DialogActions busy={saving} confirmLabel={t("common.save")} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
