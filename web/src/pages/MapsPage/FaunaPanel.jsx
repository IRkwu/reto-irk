import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import AssetImage from "../../components/AssetImage/AssetImage.jsx";
import BoldValues from "../../components/Expedition/BoldValues.jsx";
import Checkbox from "../../components/Expedition/Checkbox.jsx";
import ChooserDialog from "../../components/Expedition/ChooserDialog.jsx";
import ConfirmPanel from "../../components/Expedition/ConfirmPanel.jsx";
import DinoName from "../../components/Expedition/DinoName.jsx";
import DinoOption from "../../components/Expedition/DinoOption.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import GameLogo from "../../components/Expedition/GameLogo.jsx";
import Note from "../../components/Expedition/Note.jsx";
import Picture from "../../components/Expedition/Picture.jsx";
import SearchField from "../../components/Expedition/SearchField.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useNotifications } from "../../components/Notifications";
import { useLatestLoad } from "../../hooks/useLatestLoad.js";
import { useStaleRequestGuard } from "../../hooks/useStaleRequestGuard";
import { useI18n } from "../../i18n";
import { dinoService } from "../../services/dinoService";
import { mapService } from "../../services/mapService";
import { getDinoIconUrl } from "../../utils/dinoIcons";
import { restoreFocus } from "../../utils/focus.js";
import { byName, listAll, matchesText, shorten } from "../../utils/listing.js";
import { itemsInGame } from "../../utils/records.js";
import { shouldConfirmDangerousActions } from "../../utils/settings";

const fetchDinos = async () => (await listAll(dinoService.list)).sort(byName);

const isExclusive = (dino) => dino.game === "ark_survival_ascended";

export default function FaunaPanel({ map, game, dinos, failed, onChanged, onRetry }) {
  const { t } = useI18n();
  const { success, error: notifyError } = useNotifications();
  const { nextRequestId, isCurrentRequest } = useStaleRequestGuard();
  const [catalog, setCatalog] = useState(null);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [onlyAscended, setOnlyAscended] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [recentIds, setRecentIds] = useState([]);
  const addRef = useRef(null);
  const gridRef = useRef(null);

  const showCatalog = useCallback((data) => {
    setCatalog(data);
    setCatalogFailed(false);
  }, []);
  const showCatalogError = useCallback(() => setCatalogFailed(true), []);
  const loadCatalog = useLatestLoad(fetchDinos, showCatalog, showCatalogError);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    gridRef.current?.querySelector(".recent")?.scrollIntoView({ block: "nearest" });
  }, [recentIds]);

  const assignedIds = new Set(dinos?.map((dino) => dino.id));
  const available =
    dinos && catalog
      ? itemsInGame(catalog, game).filter((dino) => dino.is_active && !assignedIds.has(dino.id))
      : [];
  const exclusiveCount = dinos?.filter(isExclusive).length ?? 0;
  const showsOnlyExclusives = onlyAscended && exclusiveCount > 0;

  function retryCatalog() {
    setCatalogFailed(false);
    loadCatalog();
  }

  function changeQuery(value) {
    setQuery(value);
    setRecentIds([]);
  }

  function changeOnlyAscended(checked) {
    setOnlyAscended(checked);
    setRecentIds([]);
  }

  function startChange() {
    setBusy(true);
    setRecentIds([]);
    return nextRequestId();
  }

  function finishChange() {
    flushSync(() => setBusy(false));
    restoreFocus(addRef.current);
  }

  async function addDinos(picked) {
    setChoosing(false);
    const requestId = startChange();
    const added = [];
    const rejected = [];
    let reason = "";

    for (const dino of picked) {
      try {
        await mapService.addDino(map.id, dino.id);
        added.push(dino);
      } catch (err) {
        rejected.push(dino.name);
        reason ||= err.message || "";
      }
    }
    await onChanged(map.id, { keepData: rejected.length > 0 });

    if (added.length) {
      setQuery("");
      setOnlyAscended(false);
      setRecentIds(added.map((dino) => dino.id));
    }

    if (rejected.length) {
      const names = { names: rejected.join(", ") };
      notifyError(
        isCurrentRequest(requestId)
          ? t("mapsPage.addDinosFailed", names)
          : t("mapsPage.failedInMap", {
              action: t("mapsPage.addDinoError", names),
              map: map.name,
              message: reason,
            })
      );
    } else {
      success(
        added.length === 1
          ? t("mapsPage.addDinoNotice", { name: added[0].name, map: map.name })
          : t("mapsPage.dinosAdded", { count: added.length, map: map.name })
      );
    }

    finishChange();
  }

  async function removeDino(dino) {
    const names = { name: dino.name, map: map.name };
    setRemoving(null);
    const requestId = startChange();

    try {
      await mapService.removeDino(map.id, dino.id);
      success(t("mapsPage.removeDinoNotice", names));
      await onChanged(map.id);
    } catch (err) {
      const action = t("mapsPage.removeDinoError", names);
      notifyError(
        isCurrentRequest(requestId)
          ? err.message || action
          : t("mapsPage.failedInMap", { action, map: map.name, message: err.message || "" })
      );
      await onChanged(map.id, { keepData: true });
    }

    finishChange();
  }

  function requestRemove(dino) {
    if (shouldConfirmDangerousActions()) {
      setRemoving(dino);
      return;
    }

    removeDino(dino);
  }

  function renderDino(dino) {
    return (
      <li key={dino.id} className={recentIds.includes(dino.id) ? "recent" : undefined}>
        <AssetImage
          src={getDinoIconUrl(dino.name)}
          className="etched"
          alt=""
          loading="lazy"
          fallback={<Picture dino={dino} loading="lazy" />}
        />
        <DinoName name={dino.name} />
        {isExclusive(dino) ? (
          <span
            className="exclusive"
            role="img"
            title={t("mapsPage.onlyAscended")}
            aria-label={t("mapsPage.onlyAscended")}
          >
            <GameLogo game={dino.game} />
          </span>
        ) : null}
        <button
          type="button"
          data-remove-species={dino.id}
          title={t("mapsPage.removeDinoTitle")}
          aria-label={t("mapsPage.removeDinoFromMap", { name: dino.name, map: map.name })}
          disabled={busy}
          onClick={() => requestRemove(dino)}
        >
          <ExpeditionIcon name="close" />
        </button>
      </li>
    );
  }

  function renderDinos() {
    if (failed) {
      return (
        <StateNotice
          kind="error"
          message={t("dinosPage.loadError")}
          actionLabel={t("common.retry")}
          onAction={() => onRetry(map.id)}
        />
      );
    }

    if (!dinos) {
      return <StateNotice kind="loading" />;
    }

    const visible = dinos
      .filter(
        (dino) => matchesText(dino.name, query) && (!showsOnlyExclusives || isExclusive(dino))
      )
      .sort(byName);

    if (visible.length) {
      return (
        <ul className="faunaGrid" ref={gridRef}>
          {visible.map(renderDino)}
        </ul>
      );
    }

    if (showsOnlyExclusives && dinos.some((dino) => matchesText(dino.name, query))) {
      return (
        <Note icon="search" title={t("mapsPage.noExclusiveMatches", { query: shorten(query) })}>
          <button type="button" onClick={() => changeOnlyAscended(false)}>
            {t("common.searchAll")}
          </button>
        </Note>
      );
    }

    if (dinos.length) {
      return (
        <Note icon="search" title={t("mapsPage.noDinoMatches", { query: shorten(query) })}>
          <button type="button" onClick={() => changeQuery("")}>
            {t("common.clearSearch")}
          </button>
        </Note>
      );
    }

    return (
      <Note icon="dinos" title={t("mapsPage.noMapDinos")} text={t("mapsPage.noMapDinosHint")}>
        {available.length && !busy ? (
          <button type="button" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
            {t("mapsPage.addDinos")}
          </button>
        ) : null}
      </Note>
    );
  }

  return (
    <>
      <section className="fauna">
        <div className="faunaTools">
          <SearchField
            label={t("mapsPage.searchDinoInMap")}
            placeholder={t("mapsPage.searchDinoPlaceholder")}
            value={query}
            onChange={changeQuery}
          />
          {exclusiveCount ? (
            <Checkbox checked={onlyAscended} onChange={changeOnlyAscended}>
              {t("mapsPage.onlyAscended")} ({exclusiveCount})
            </Checkbox>
          ) : null}
          <button
            ref={addRef}
            type="button"
            className="primary"
            aria-haspopup="dialog"
            disabled={busy || !available.length}
            onClick={() => setChoosing(true)}
          >
            <ExpeditionIcon name="plus" /> {t("mapsPage.addDinos")}
          </button>
        </div>
        {catalogFailed ? (
          <StateNotice
            kind="error"
            message={t("dinosPage.loadError")}
            actionLabel={t("common.retry")}
            onAction={retryCatalog}
          />
        ) : null}
        {renderDinos()}
      </section>
      {choosing ? (
        <ChooserDialog
          open
          multiple
          label={t("mapsPage.addDinosTo", { map: map.name })}
          hint={t("dinosPage.searchLabel")}
          verb={t("mapsPage.add")}
          items={available}
          keywordsOf={(dino) => dino.name}
          renderItem={(dino) => <DinoOption dino={dino} />}
          onChoose={addDinos}
          onClose={() => setChoosing(false)}
        />
      ) : null}
      {removing ? (
        <ConfirmPanel
          open
          title={t("mapsPage.removeDinoTitle")}
          message={<span className="hint">{t("mapsPage.removeDinoHint")}</span>}
          confirmLabel={t("mapsPage.removeDinoTitle")}
          danger
          onConfirm={() => removeDino(removing)}
          onCancel={() => setRemoving(null)}
        >
          <div className="removeSpecies">
            <Picture dino={removing} />
            <p>
              <BoldValues
                template={t("mapsPage.removeDinoMessage")}
                values={{ name: removing.name, map: map.name }}
              />
            </p>
          </div>
        </ConfirmPanel>
      ) : null}
    </>
  );
}
