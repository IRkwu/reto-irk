import { useState } from "react";
import Button from "../../components/Expedition/Button.jsx";
import Dialog from "../../components/Expedition/Dialog.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import { useI18n } from "../../i18n";
import { challengeService } from "../../services/challengeService";

const REASONS = ["bored", "noTime"];
const REASON_LIMIT = 120;

export default function CancelRunDialog({ challenge, onCancelled, onClose }) {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();

    if (saving) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await challengeService.cancel(challenge.id, reason.trim());
      onCancelled();
    } catch (err) {
      setError(err.message || t("editor.cancelError"));
      setSaving(false);
    }
  }

  return (
    <Dialog open title={t("editor.cancelRun")} busy={saving} onClose={onClose}>
      <form className="cancelForm" onSubmit={submit}>
        <p>{t("cancelRun.message", { name: challenge.name })}</p>
        <label>
          <span>
            {t("cancelRun.reason")} <small>{t("cancelRun.optional")}</small>
          </span>
          <input
            name="reason"
            maxLength={REASON_LIMIT}
            autoComplete="off"
            placeholder={t("cancelRun.reasonPlaceholder")}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        <OptionGroup
          className="reasons"
          label={t("cancelRun.commonReasons")}
          options={REASONS.map((key) => {
            const text = t(`cancelRun.reasons.${key}`);
            return { id: text, content: text };
          })}
          value={reason}
          onChange={(text) => setReason(text === reason ? "" : text)}
        />
        {error ? (
          <p className="zoneIssue" role="alert">
            {error}
          </p>
        ) : null}
        <div className="actions">
          <Button disabled={saving} onClick={onClose}>
            {t("cancelRun.keepPlaying")}
          </Button>
          <Button type="submit" variant="danger" disabled={saving}>
            {t("editor.cancelRun")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
