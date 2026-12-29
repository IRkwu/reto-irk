import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import { restoreFocus } from "../../utils/focus.js";
import Dialog from "./Dialog.jsx";
import ImageField from "./ImageField.jsx";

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
  const actionRef = useRef(null);
  const saveFirstId = useId();
  const initialName = entity?.name || "";
  const initialImage = entity?.[IMAGE_FIELDS[kind]] || "";
  const [name, setName] = useState(entity?.name || defaultName);
  const [image, setImage] = useState(initialImage);
  const unsaved = extrasChanged || name !== initialName || image !== initialImage;

  useEffect(() => {
    if (!busy) {
      restoreFocus(actionRef.current);
    }
  }, [busy]);

  function submit(event) {
    event.preventDefault();
    actionRef.current = event.nativeEvent.submitter;
    onSubmit({ name: name.trim(), image: image.trim() });
  }

  function act(event, action) {
    actionRef.current = event.currentTarget;
    action();
  }

  return (
    <form className="editor" onSubmit={submit}>
      <label>
        {t("common.name")}
        <input
          name="name"
          required
          maxLength={55}
          pattern=".*\S.*"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <ImageField
        kind={kind}
        value={image}
        onChange={setImage}
        player={{ ...player, name: name.trim() || "?" }}
      />
      {children}
      {error ? (
        <p className="zoneIssue" role="alert">
          {error}
        </p>
      ) : null}
      <div className="actions">
        {entity ? (
          <div className="entityActions">
            <button
              type="button"
              disabled={busy || unsaved}
              aria-describedby={unsaved ? saveFirstId : undefined}
              onClick={(event) => act(event, onToggleActive)}
            >
              {t(entity.is_active ? "common.deactivate" : "common.activate")}
            </button>
            <button
              type="button"
              className="remove"
              disabled={busy}
              onClick={(event) => act(event, onDelete)}
            >
              {t("common.delete")}
            </button>
            {unsaved ? <small id={saveFirstId}>{t("common.saveBeforeToggle")}</small> : null}
          </div>
        ) : null}
        <button type="button" disabled={busy} onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button type="submit" className="primary" disabled={busy}>
          {t(entity ? "common.save" : "common.create")}
        </button>
      </div>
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
