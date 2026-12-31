import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BlankScene from "../../components/Expedition/BlankScene.jsx";
import Button from "../../components/Expedition/Button.jsx";
import CatalogBlank from "../../components/Expedition/CatalogBlank.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import GameFilter from "../../components/Expedition/GameFilter.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import Toolbar from "../../components/Expedition/Toolbar.jsx";
import { useLatestLoad } from "../../hooks/useLatestLoad.js";
import { useI18n } from "../../i18n";
import {
  forgetMapRelations,
  loadAllMapRelations,
  loadMapRelations,
} from "../../services/catalogRelations.js";
import { mapService } from "../../services/mapService";
import { countLabel, mapCountsLabel } from "../../utils/countLabel.js";
import { GAME_LABELS, gameFilterFrom, WIDEST_GAME } from "../../utils/gameLabels";
import { byName, listAll, matchesText } from "../../utils/listing.js";
import { getStoredPageFilters, savePageFilters } from "../../utils/pageFilters";
import { isAvailableInGame, itemsInGame } from "../../utils/records.js";
import MapDetail from "./MapDetail.jsx";
import MapDialog from "./MapDialog.jsx";
import MapsSkeleton from "./MapsSkeleton.jsx";

const HORIZONTAL_LIST_QUERY =
  "(max-width: 900px), (max-width: 1200px) and (orientation: portrait)";

const fetchMaps = async () => (await listAll(mapService.list)).sort(byName);

const noop = () => {};

function matchesFilters(map, search, gameFilter) {
  return matchesText(map.name, search) && isAvailableInGame(gameFilter, map.game);
}

function revealChosen(list) {
  const row = list?.querySelector(".chosen");
  if (!row) {
    return;
  }

  const box = list.getBoundingClientRect();
  const chosen = row.getBoundingClientRect();
  if (chosen.top < box.top || chosen.bottom > box.bottom) {
    list.scrollTop += chosen.top - box.top;
  }
  if (chosen.left < box.left || chosen.right > box.right) {
    list.scrollLeft += chosen.left - box.left;
  }
}

export default function MapsPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedId = searchParams.get("map");
  const linkedGame = searchParams.get("game");
  const [storedFilters] = useState(() =>
    getStoredPageFilters("maps", { search: "", gameFilter: "" })
  );
  const [search, setSearch] = useState(storedFilters.search);
  const [gameFilter, setGameFilter] = useState(() =>
    gameFilterFrom(
      Object.hasOwn(GAME_LABELS, linkedGame) ? linkedGame : storedFilters.gameFilter
    )
  );
  const [maps, setMaps] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [relations, setRelations] = useState(() => new Map());
  const [form, setForm] = useState(null);
  const [view, setView] = useState("zones");
  const listRef = useRef(null);
  const savedIdRef = useRef(null);
  const mapsRef = useRef([]);
  const relationsRef = useRef(relations);
  const reloadsRef = useRef(new Map());
  const linkCheckedRef = useRef(false);

  const visible = useMemo(
    () => (maps || []).filter((map) => matchesFilters(map, search, gameFilter)),
    [maps, search, gameFilter]
  );
  const selected = visible.find((map) => String(map.id) === linkedId) || visible[0];

  const showMaps = useCallback((data) => {
    setMaps(data);
    setLoadError(null);
  }, []);
  const showLoadError = useCallback((err) => setLoadError(err.message || ""), []);
  const loadMaps = useLatestLoad(fetchMaps, showMaps, showLoadError);

  const fetchMissingRelations = useCallback(
    () => loadAllMapRelations(mapsRef.current.filter((map) => !relationsRef.current.get(map.id))),
    []
  );
  const addRelations = useCallback((loaded) => {
    setRelations((current) => {
      const next = new Map(current);
      for (const [id, data] of loaded) {
        if (!current.get(id)) {
          next.set(id, data);
        }
      }
      return next;
    });
  }, []);
  const loadRelations = useLatestLoad(fetchMissingRelations, addRelations, noop);

  useEffect(() => {
    loadMaps();
  }, [loadMaps]);

  useEffect(() => {
    relationsRef.current = relations;
  }, [relations]);

  useEffect(() => {
    if (maps) {
      mapsRef.current = maps;
      loadRelations();
    }
  }, [maps, loadRelations]);

  useEffect(() => {
    if (linkedGame === null) {
      return;
    }

    setSearchParams(
      (current) => {
        current.delete("game");
        return current;
      },
      { replace: true }
    );
  }, [linkedGame, setSearchParams]);

  useEffect(() => {
    if (!maps || linkCheckedRef.current) {
      return;
    }

    linkCheckedRef.current = true;
    const linked = maps.find((map) => String(map.id) === linkedId);
    if (!linked) {
      return;
    }

    if (!matchesText(linked.name, search)) {
      setSearch("");
    }
    if (!isAvailableInGame(gameFilter, linked.game)) {
      setGameFilter(WIDEST_GAME);
    }
  }, [maps, linkedId, search, gameFilter]);

  useEffect(() => {
    savePageFilters("maps", { search, gameFilter });
  }, [search, gameFilter]);

  useLayoutEffect(() => {
    revealChosen(listRef.current);
  }, [selected?.id, visible.length, loadError]);

  useEffect(() => {
    if (!selected || selected.id !== savedIdRef.current) {
      return;
    }

    savedIdRef.current = null;
    const editButton = document.querySelector(".mapTitle .edit");
    editButton?.focus({ preventScroll: true });
    editButton?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  useEffect(() => {
    const narrow = window.matchMedia(HORIZONTAL_LIST_QUERY);
    const reveal = () => revealChosen(listRef.current);

    narrow.addEventListener("change", reveal);
    return () => narrow.removeEventListener("change", reveal);
  }, []);

  function selectMap(id) {
    setSearchParams({ map: String(id) }, { replace: true });
  }

  function retryMaps() {
    setLoadError(null);
    loadMaps();
  }

  async function refreshRelations(mapId, { keepData = false } = {}) {
    forgetMapRelations(mapId);
    const request = loadMapRelations(mapId).catch(() => null);
    reloadsRef.current.set(mapId, request);
    const data = await request;

    if (reloadsRef.current.get(mapId) === request && (data || !keepData)) {
      setRelations((current) => new Map(current).set(mapId, data));
    }
  }

  function retryRelations(mapId) {
    setRelations((current) => new Map([...current].filter(([id]) => id !== mapId)));
    refreshRelations(mapId);
  }

  function showSaved(saved) {
    setForm(null);
    setMaps((current) => [...current.filter((map) => map.id !== saved.id), saved].sort(byName));
    if (!matchesText(saved.name, search)) {
      setSearch("");
    }
    if (!isAvailableInGame(gameFilter, saved.game)) {
      setGameFilter(WIDEST_GAME);
    }
    selectMap(saved.id);
    savedIdRef.current = saved.id;
    retryMaps();
  }

  function removeDeleted() {
    const deletedId = form.map.id;
    setForm(null);
    setMaps((current) => current.filter((map) => map.id !== deletedId));
    if (String(deletedId) === linkedId) {
      setSearchParams({}, { replace: true });
    }
    retryMaps();
  }

  function renderZoneTotal() {
    if (!visible.every((map) => relations.get(map.id))) {
      return null;
    }

    const total = visible.reduce((sum, map) => sum + relations.get(map.id).zones.length, 0);
    return <span>{countLabel(t, total, "common.oneZone", "common.manyZones")}</span>;
  }

  function renderFilters() {
    return (
      <>
        <GameFilter value={gameFilter} onChange={setGameFilter} />
        {maps ? (
          <small className="resultCount">
            {countLabel(t, visible.length, "mapsPage.oneMap", "mapsPage.manyMaps")}
            {renderZoneTotal()}
          </small>
        ) : null}
      </>
    );
  }

  function renderRow(map) {
    const chosen = map.id === selected.id;
    const loaded = relations.get(map.id);

    return (
      <div key={map.id} className={chosen ? "mapRow chosen" : "mapRow"}>
        <button
          type="button"
          className="selectEntry"
          aria-pressed={chosen}
          onClick={() => selectMap(map.id)}
        >
          <MapPicture map={map} className="thumb" loading="lazy" />
          <span>
            <strong>{map.name}</strong>
            <small>
              {loaded
                ? mapCountsLabel(t, {
                    zones: loaded.zones,
                    dinos: itemsInGame(loaded.dinos, gameFilter),
                  })
                : null}
            </small>
          </span>
        </button>
      </div>
    );
  }

  function renderResults() {
    if (loadError !== null) {
      return (
        <StateNotice
          message={loadError || t("mapsPage.loadError")}
          actionLabel={t("common.retry")}
          onAction={retryMaps}
        />
      );
    }

    if (!maps) {
      return <MapsSkeleton />;
    }

    if (!maps.length) {
      return (
        <BlankScene
          section="maps"
          title={t("mapsPage.blank.title")}
          text={t("mapsPage.blank.text")}
        >
          <Button variant="primary" onClick={() => setForm({ map: null })}>
            <ExpeditionIcon name="plus" /> {t("mapsPage.newMap")}
          </Button>
        </BlankScene>
      );
    }

    if (!visible.length) {
      return (
        <CatalogBlank
          section="maps"
          texts="mapsPage"
          search={search}
          game={gameFilter}
          items={maps}
          onShowWidest={() => setGameFilter(WIDEST_GAME)}
          onClearSearch={() => setSearch("")}
          onCreate={(name) => setForm({ map: null, name })}
        />
      );
    }

    return (
      <div className="atlas">
        <div className="mapList" ref={listRef} aria-label={t("mapsPage.title")}>
          <div className="mapRows" style={{ "--half": Math.ceil(visible.length / 2) }}>
            {visible.map(renderRow)}
          </div>
        </div>
        <MapDetail
          key={selected.id}
          map={selected}
          game={gameFilter}
          relations={relations.get(selected.id)}
          view={view}
          onEdit={(map) => setForm({ map })}
          onViewChange={setView}
          onChanged={refreshRelations}
          onRetry={retryRelations}
        />
      </div>
    );
  }

  return (
    <ExpeditionLayout>
      <Toolbar
        title={t("mapsPage.title")}
        filters={renderFilters()}
        search={search}
        searchLabel={t("mapsPage.searchLabel")}
        onSearch={setSearch}
        createLabel={t("mapsPage.newMap")}
        createDisabled={!maps}
        onCreate={() => setForm({ map: null })}
      />
      <section id="results">{renderResults()}</section>
      <MapDialog
        open={Boolean(form)}
        map={form?.map}
        defaultName={form?.name}
        onSaved={showSaved}
        onDeleted={removeDeleted}
        onClose={() => setForm(null)}
      />
    </ExpeditionLayout>
  );
}
