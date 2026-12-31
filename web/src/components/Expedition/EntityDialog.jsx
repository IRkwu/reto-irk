import { useId, useState } from "react";
import { useI18n } from "../../i18n";
import Button from "./Button.jsx";
import Dialog from "./Dialog.jsx";
import DialogActions from "./DialogActions.jsx";
import FormError from "./FormError.jsx";
import ImageField from "./ImageField.jsx";
import NameField from "./NameField.jsx";

const IMAGE_FIELDS = { players: "icon_url", dinos: "image_url", maps: "image_url" };

function EntityForm({
  kind,
  entity,
  defaultName = "",
  player,
  extrasChanged,
  busy,
  error,
  children,
  onSubmit,
  onToggleActive,
  onDelete,
  onClose,
}) {
  const { t } = useI18n();
  const saveFirstId = useId();
  const initialName = entity?.name || "";
  const initialImage = entity?.[IMAGE_FIELDS[kind]] || "";
  const [name, setName] = useState(entity?.name || defaultName);
  const [image, setImage] = useState(initialImage);
  const unsaved = extrasChanged || name !== initialName || image !== initialImage;

  function submit(event) {
    event.preventDefault();
    onSubmit({ name: name.trim(), image: image.trim() });
  }

  return (
    <form className="editor" onSubmit={submit}>
      <NameField label={t("common.name")} value={name} onChange={setName} />
      <ImageField
        kind={kind}
        value={image}
        onChange={setImage}
        player={{ ...player, name: name.trim() || "?" }}
      />
      {children}
      <FormError>{error}</FormError>
      <DialogActions
        busy={busy}
        confirmLabel={t(entity ? "common.save" : "common.create")}
        onCancel={onClose}
      >
        {entity ? (
          <div className="entityActions">
            <Button
              disabled={busy || unsaved}
              aria-describedby={unsaved ? saveFirstId : undefined}
              onClick={() => onToggleActive()}
            >
              {t(entity.is_active ? "common.deactivate" : "common.activate")}
            </Button>
            <Button variant="dangerQuiet" disabled={busy} onClick={() => onDelete()}>
              {t("common.delete")}
            </Button>
            {unsaved ? <small id={saveFirstId}>{t("common.saveBeforeToggle")}</small> : null}
          </div>
        ) : null}
      </DialogActions>
    </form>
  );
}

export default function EntityDialog({ open, title, busy = false, onClose, ...form }) {
  return (
    <Dialog open={open} title={title} busy={busy} onClose={onClose}>
      <EntityForm key={form.entity?.id ?? "new"} {...form} busy={busy} onClose={onClose} />
    </Dialog>
  );
}
