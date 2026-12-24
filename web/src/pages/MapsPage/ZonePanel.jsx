import { useEffect, useRef, useState } from "react";
import BoldValues from "../../components/Expedition/BoldValues.jsx";
import ChooserField from "../../components/Expedition/ChooserField.jsx";
import ConfirmPanel from "../../components/Expedition/ConfirmPanel.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import ZoneText from "../../components/Expedition/ZoneText.jsx";
import { useNotifications } from "../../components/Notifications";
import { useStaleRequestGuard } from "../../hooks/useStaleRequestGuard";
import { useI18n } from "../../i18n";
import { spawnZoneService } from "../../services/mapService";
import { shouldConfirmDangerousActions } from "../../utils/settings";
import { hasZoneNamed, joinZone, splitZone, ZONE_LEVELS } from "../../utils/zones.js";

const NAME_INPUT = ".zoneForm input";
const ADD_BUTTON = ".keyHead button";
const editButtonOf = (zoneId) => `[data-zone="${zoneId}"] button`;

export default function ZonePanel({ map, zones, failed, onChanged, onRetry }) {
  const { t } = useI18n();
  const { success, error: notifyError } = useNotifications();
  const { nextRequestId, isCurrentRequest } = useStaleRequestGuard();
  const [draft, setDraft] = useState(null);
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [recentId, setRecentId] = useState(null);
  const panelRef = useRef(null);
  const focusRef = useRef(null);
  const adding = Boolean(draft && !draft.zone);
  const editedZone = zones?.find((zone) => zone.id === draft?.zone?.id);
  const levels = ["", ...ZONE_LEVELS].map((id) => ({
    id,
    name: id ? t(`zones.levels.${id}`) : t("mapsPage.noDifficulty"),
  }));

  useEffect(() => {
    const target = focusRef.current && panelRef.current.querySelector(focusRef.current);
    if (!target) {
      return;
    }

    focusRef.current = null;
    target.focus({ preventScroll: true });
    target.closest(".zone, .zoneForm")?.scrollIntoView({ block: "nearest" });
  }, [draft, zones, busy]);

  function openForm(zone) {
    setDraft({ zone, ...(zone ? splitZone(zone.name) : { name: "", level: "" }) });
    setIssue("");
    setRecentId(null);
    focusRef.current = NAME_INPUT;
  }

  function closeForm() {
    focusRef.current = editedZone ? editButtonOf(editedZone.id) : ADD_BUTTON;
    setDraft(null);
  }

  function changeDraft(changes) {
    setDraft((current) => ({ ...current, ...changes }));
    setIssue("");
  }

  async function apply(change, failedKey, notice) {
    const requestId = nextRequestId();
    setBusy(true);
    setIssue("");

    try {
      const saved = await change();
      success(notice);
      await onChanged(map.id);
      setDraft(null);
      setRecentId(saved?.id ?? null);
      focusRef.current = saved ? editButtonOf(saved.id) : ADD_BUTTON;
    } catch (err) {
      if (isCurrentRequest(requestId)) {
        setIssue(err.message || t(failedKey));
      } else {
        notifyError(
          t("mapsPage.failedInMap", {
            action: t(failedKey),
            map: map.name,
            message: err.message || "",
          })
        );
      }
      await onChanged(map.id, { keepData: true });
      focusRef.current = NAME_INPUT;
    }

    setBusy(false);
  }

  function save(event) {
    event.preventDefault();
    if (busy) {
      return;
    }

    const name = draft.name.trim();
    if (!name) {
      setIssue(t("mapsPage.zoneNameRequired"));
      return;
    }
    if (hasZoneNamed(zones || [], name, draft.zone?.id)) {
      setIssue(t("mapsPage.zoneNameTaken", { map: map.name }));
      return;
    }

    const changes = { name: joinZone(name, draft.level) };
    apply(
      () =>
        draft.zone
          ? spawnZoneService.update(map.id, draft.zone.id, changes)
          : spawnZoneService.create(map.id, { ...changes, is_active: true }),
      "mapsPage.saveZoneError",
      draft.zone ? t("mapsPage.zoneUpdated") : t("mapsPage.zoneAdded", { name, map: map.name })
    );
  }

  function remove() {
    const { id, name } = draft.zone;

    setConfirming(false);
    apply(
      () => spawnZoneService.remove(map.id, id),
      "mapsPage.deleteZoneError",
      t("mapsPage.zoneDeleted", { name: splitZone(name).name, map: map.name })
    );
  }

  function requestRemove() {
    if (shouldConfirmDangerousActions()) {
      setConfirming(true);
      return;
    }

    remove();
  }

  function cancelOnEscape(event) {
    if (event.key === "Escape" && !busy && event.currentTarget.contains(event.target)) {
      event.preventDefault();
      closeForm();
    }
  }

  function renderForm() {
    return (
      <form
        key={draft.zone?.id ?? "new"}
        className="zoneForm"
        noValidate
        onSubmit={save}
        onKeyDown={cancelOnEscape}
      >
        <label>
          {t("common.name")}
          <input
            name="zone"
            required
            maxLength={60}
            autoComplete="off"
            readOnly={busy}
            value={draft.name}
            onChange={(event) => changeDraft({ name: event.target.value })}
          />
        </label>
        <div className="field">
          <span>{t("mapsPage.difficulty")}</span>
          <ChooserField
            label={t("mapsPage.difficulty")}
            items={levels}
            selectedId={draft.level}
            disabled={busy}
            nameOf={(level) => level.name}
            onChange={(level) => changeDraft({ level })}
          />
        </div>
        <p className="zoneIssue" role="alert">
          {issue}
        </p>
        <div className="actions">
          {draft.zone ? (
            <button type="button" className="dropZone" disabled={busy} onClick={requestRemove}>
              {t("common.delete")}
            </button>
          ) : null}
          <button type="button" disabled={busy} onClick={closeForm}>
            {t("common.cancel")}
          </button>
          <button type="submit" className="primary" disabled={busy}>
            {t(draft.zone ? "common.save" : "mapsPage.add")}
          </button>
        </div>
      </form>
    );
  }

  function renderRow(zone) {
    return (
      <div key={zone.id} className={zone.id === recentId ? "zone recent" : "zone"} data-zone={zone.id}>
        <ZoneText name={zone.name} />
        <button
          type="button"
          className="square"
          title={t("mapsPage.editZone")}
          aria-label={t("mapsPage.editItem", { name: splitZone(zone.name).name })}
          disabled={busy}
          onClick={() => openForm(zone)}
        >
          <ExpeditionIcon name="edit" />
        </button>
      </div>
    );
  }

  function renderZones() {
    if (failed) {
      return (
        <StateNotice
          kind="error"
          message={t("mapsPage.zonesError")}
          actionLabel={t("common.retry")}
          onAction={() => onRetry(map.id)}
        />
      );
    }

    if (!zones) {
      return <StateNotice kind="loading" />;
    }

    return (
      <div className="zones">
        {draft && !editedZone ? renderForm() : null}
        {zones.map((zone) => (zone === editedZone ? renderForm() : renderRow(zone)))}
        {!zones.length && !draft ? <p className="muted">{t("mapsPage.noZones")}</p> : null}
      </div>
    );
  }

  return (
    <>
      <div className="key" ref={panelRef}>
        <div className="keyHead">
          <h3>
            {t("mapsPage.spawnZones")} {zones ? <small>{zones.length}</small> : null}
          </h3>
          <button
            type="button"
            className="outline"
            disabled={!zones || busy || adding}
            onClick={() => openForm(null)}
          >
            <ExpeditionIcon name="plus" /> {t("mapsPage.addZone")}
          </button>
        </div>
        {renderZones()}
      </div>
      {confirming ? (
        <ConfirmPanel
          open
          title={t("mapsPage.deleteZoneTitle")}
          message={
            <BoldValues
              template={t("mapsPage.deleteZoneMessage")}
              values={{ name: splitZone(draft.zone.name).name, map: map.name }}
            />
          }
          confirmLabel={t("mapsPage.deleteZoneTitle")}
          danger
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </>
  );
}
