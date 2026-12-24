import { useState } from "react";
import { useI18n } from "../../i18n";
import { challengeService } from "../../services/challengeService";
import { countLabel } from "../../utils/countLabel.js";
import ChoiceCards from "./ChoiceCards.jsx";
import Dialog from "./Dialog.jsx";
import OptionGroup from "./OptionGroup.jsx";

const REASONS = ["noLives", "bored", "noTime"];
const REASON_LIMIT = 120;

export default function EndRunDialog({ challenge, pending, onEnded, onClose }) {
  const { t } = useI18n();
  const [result, setResult] = useState(pending ? "cancelled" : "completed");
  const [reason, setReason] = useState(
    challenge.current_lives ? "" : t("endRun.reasons.noLives")
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const cancelling = result === "cancelled";
  const blocked = !cancelling && pending > 0;

  async function submit(event) {
    event.preventDefault();

    if (blocked || saving) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      if (cancelling) {
        await challengeService.cancel(challenge.id, reason.trim());
      } else {
        await challengeService.complete(challenge.id);
      }
      await onEnded(result);
    } catch (err) {
      setError(err.message || t("endRun.error"));
      setSaving(false);
    }
  }

  function renderOption(id, note) {
    return (
      <span>
        {t(`status.${id}`)}
        <small>{note}</small>
      </span>
    );
  }

  return (
    <Dialog open title={t("endRun.action")} busy={saving} onClose={onClose}>
      <form className="endForm" onSubmit={submit}>
        <p>{t("endRun.message", { name: challenge.name })}</p>
        <ChoiceCards
          legend={t("endRun.result")}
          name="result"
          options={[
            {
              id: "completed",
              disabled: pending > 0,
              content: renderOption(
                "completed",
                pending
                  ? countLabel(t, pending, "endRun.onePending", "endRun.manyPending")
                  : t("endRun.allTamed")
              ),
            },
            { id: "cancelled", content: renderOption("cancelled", t("endRun.early")) },
          ]}
          value={result}
          onChange={setResult}
        />
        {cancelling ? (
          <div className="why">
            <label>
              <span>
                {t("endRun.reason")} <small>{t("endRun.optional")}</small>
              </span>
              <input
                name="reason"
                maxLength={REASON_LIMIT}
                autoComplete="off"
                placeholder={t("endRun.reasonPlaceholder")}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <OptionGroup
              className="reasons"
              label={t("endRun.commonReasons")}
              options={REASONS.map((key) => {
                const text = t(`endRun.reasons.${key}`);
                return { id: text, content: text };
              })}
              value={reason}
              onChange={(text) => setReason(text === reason ? "" : text)}
            />
          </div>
        ) : null}
        {error ? (
          <p className="zoneIssue" role="alert">
            {error}
          </p>
        ) : null}
        <div className="actions">
          <button type="button" disabled={saving} onClick={onClose}>
            {t("endRun.keepPlaying")}
          </button>
          <button
            type="submit"
            className={cancelling ? "removeConfirm" : "primary"}
            disabled={saving || blocked}
          >
            {t("endRun.action")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
