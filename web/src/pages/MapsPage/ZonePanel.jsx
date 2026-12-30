import { useEffect, useMemo, useRef, useState } from "react";
import BoldValues from "../../components/Expedition/BoldValues.jsx";
import ChooserField from "../../components/Expedition/ChooserField.jsx";
import ConfirmPanel from "../../components/Expedition/ConfirmPanel.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import GameLogo from "../../components/Expedition/GameLogo.jsx";
import LevelMark from "../../components/Expedition/LevelMark.jsx";
import Note from "../../components/Expedition/Note.jsx";
import SpawnMap from "../../components/Expedition/SpawnMap.jsx";
import SpotList from "../../components/Expedition/SpotList.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useNotifications } from "../../components/Notifications";
import { prefersCalm } from "../../components/Roulette/wheel.js";
import { useStaleRequestGuard } from "../../hooks/useStaleRequestGuard";
import { useI18n } from "../../i18n";
import { spawnZoneService } from "../../services/mapService";
import { focusWithoutKeyboard } from "../../utils/focus.js";
import { shouldConfirmDangerousActions } from "../../utils/settings";
import {
  buildSpots,
  coordinateGroups,
  gpsAt,
  ownPointOf,
  pointToSave,
  stockSpotOf,
} from "../../utils/spawnSpots.js";
import { hasZoneNamed, ZONE_LEVELS } from "../../utils/zones.js";
import { ZonesSkeleton } from "./MapsSkeleton.jsx";

const NAME_INPUT = ".zoneForm input";
const ADD_BUTTON = ".keyHead button";
const EDIT_BUTTON = ".pinned button";
const KEEPS_CHOICE = ".spawnMap, [data-spot], .pinnedSlot, .zoneForm, dialog";
const PICK_REACH = 5;
const NO_ZONES = [];

export default function ZonePanel({ map, zones, failed, onChanged, onRetry }) {
  const { t } = useI18n();
  const { success, error: notifyError } = useNotifications();
  const { nextRequestId, isCurrentRequest } = useStaleRequestGuard();
  const [chosenId, setChosenId] = useState(null);
  const [hintId, setHintId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const sheetRef = useRef(null);
  const focusRef = useRef(null);
  const spots = useMemo(() => buildSpots(map, zones || NO_ZONES, map.game), [map, zones]);
  const chosen = spots.find((spot) => spot.id === chosenId);
  const levels = ["", ...ZONE_LEVELS].map((id) => ({
    id,
    name: id ? t(`zones.levels.${id}`) : t("mapsPage.noDifficulty"),
  }));
  const stockPoint = draft?.zone ? stockSpotOf(map, draft.zone.name)?.at : null;
  const shownPoint = draft?.point || stockPoint || null;
  const editing = Boolean(draft);

  useEffect(() => {
    const target = focusRef.current && sheetRef.current.querySelector(focusRef.current);
    if (!target) {
      return;
    }

    focusRef.current = null;
    focusWithoutKeyboard(target);
  }, [draft, zones, busy]);

  useEffect(() => {
    if (chosenId === null || editing) {
      return undefined;
    }

    function releaseOutside(event) {
      if (!event.target.closest(KEEPS_CHOICE)) {
        setChosenId(null);
      }
    }

    function releaseOnEscape(event) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
        setChosenId(null);
      }
    }

    document.addEventListener("click", releaseOutside);
    document.addEventListener("keydown", releaseOnEscape);
    return () => {
      document.removeEventListener("click", releaseOutside);
      document.removeEventListener("keydown", releaseOnEscape);
    };
  }, [chosenId, editing]);

  function revealMap() {
    sheetRef.current.querySelector(".mapImage").scrollIntoView({
      block: "nearest",
      behavior: prefersCalm() ? "auto" : "smooth",
    });
  }

  function pick(id) {
    setChosenId(id);
    setHintId(null);
  }

  function pickFromList(id) {
    pick(id);
    revealMap();
  }

  function openForm(zone) {
    setDraft({
      zone,
      point: ownPointOf(zone),
      name: zone?.name ?? "",
      level: zone?.difficulty ?? "",
    });
    setIssue("");
    setHintId(null);
    focusRef.current = NAME_INPUT;
    revealMap();
  }

  function closeForm() {
    focusRef.current = draft.zone ? EDIT_BUTTON : ADD_BUTTON;
    setDraft(null);
  }

  function changeDraft(changes) {
    setDraft((current) => ({ ...current, ...changes }));
    setIssue("");
  }

  function placePoint(point) {
    if (!busy) {
      changeDraft({ point });
    }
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
      setChosenId(saved?.id ?? null);
      focusRef.current = saved ? EDIT_BUTTON : ADD_BUTTON;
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
    if (hasZoneNamed(zones || NO_ZONES, name, draft.zone?.id)) {
      setIssue(t("mapsPage.zoneNameTaken", { map: map.name }));
      return;
    }

    const [x, y] = pointToSave(map, { ...draft, name }) || [null, null];
    const changes = { name, difficulty: draft.level || null, point_x: x, point_y: y };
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
      t("mapsPage.zoneDeleted", { name, map: map.name })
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
      event.stopPropagation();
      closeForm();
    }
  }

  function coordsText([lat, lon]) {
    return t("zones.coords", { lat: Math.round(lat), lon: Math.round(lon) });
  }

  function renderPointLine() {
    const gps = shownPoint && gpsAt(map, shownPoint);

    return (
      <div className="pointLine">
        {shownPoint ? (
          <span>{gps ? coordsText(gps) : t("mapsPage.pointSet")}</span>
        ) : (
          <span>
            {t("mapsPage.placePoint")} <small>{t("mapsPage.optional")}</small>
          </span>
        )}
        {draft.point ? (
          <button type="button" disabled={busy} onClick={() => changeDraft({ point: null })}>
            {t(stockPoint ? "mapsPage.resetPoint" : "mapsPage.clearPoint")}
          </button>
        ) : null}
      </div>
    );
  }

  function renderForm() {
    return (
      <div className="key zoneKey editing">
        <div className="keyHead">
          <h3>{t(draft.zone ? "mapsPage.editZone" : "mapsPage.newZone")}</h3>
        </div>
        <form className="zoneForm" noValidate onSubmit={save} onKeyDown={cancelOnEscape}>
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
          {renderPointLine()}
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
      </div>
    );
  }

  function renderChosen() {
    return (
      <div className="pinned">
        <div>
          <p>
            <strong>{chosen.name}</strong>
            {chosen.level ? <LevelMark level={chosen.level} /> : null}
          </p>
          <span>
            {coordinateGroups(chosen.gps).map(({ games, lat, lon }) => (
              <small key={games[0]} className="gps">
                {games.map((game) => (
                  <GameLogo key={game} game={game} />
                ))}
                {coordsText([lat, lon])}
              </small>
            ))}
          </span>
        </div>
        <button
          type="button"
          className="square"
          title={t("mapsPage.editZone")}
          aria-label={t("mapsPage.editItem", { name: chosen.name })}
          onClick={() => openForm(zones.find((zone) => zone.id === chosen.id))}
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
          message={t("mapsPage.zonesError")}
          actionLabel={t("common.retry")}
          onAction={() => onRetry(map.id)}
        />
      );
    }
    if (!zones) {
      return <ZonesSkeleton />;
    }
    if (!zones.length) {
      return (
        <Note icon="pin" title={t("mapsPage.noZones")} text={t("mapsPage.noZonesHint")}>
          <button type="button" onClick={() => openForm(null)}>
            {t("mapsPage.addZone")}
          </button>
        </Note>
      );
    }
    return (
      <SpotList
        className="zones"
        spots={spots}
        selectedId={chosenId}
        hintId={hintId}
        onHint={setHintId}
        onPick={pickFromList}
      />
    );
  }

  function renderList() {
    return (
      <div className="key zoneKey">
        <div className="keyHead">
          <h3>
            {t("mapsPage.spawnZones")} {zones ? <small>{zones.length}</small> : null}
          </h3>
          <button
            type="button"
            className="square"
            title={t("mapsPage.addZone")}
            aria-label={t("mapsPage.addZone")}
            disabled={!zones}
            onClick={() => openForm(null)}
          >
            <ExpeditionIcon name="plus" />
          </button>
        </div>
        {renderZones()}
        <div className="pinnedSlot">{chosen ? renderChosen() : null}</div>
      </div>
    );
  }

  return (
    <>
      <div className="sheet" ref={sheetRef}>
        <div className="mapImage">
          <SpawnMap
            map={map}
            spots={spots}
            selectedId={chosenId}
            hintId={hintId}
            reach={PICK_REACH}
            draft={draft ? { hiddenId: draft.zone?.id ?? null, point: shownPoint } : null}
            onHint={setHintId}
            onPick={pick}
            onPlace={placePoint}
          />
        </div>
        {draft ? renderForm() : renderList()}
      </div>
      {confirming ? (
        <ConfirmPanel
          open
          title={t("mapsPage.deleteZoneTitle")}
          message={
            <BoldValues
              template={t("mapsPage.deleteZoneMessage")}
              values={{ name: draft.zone.name, map: map.name }}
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
