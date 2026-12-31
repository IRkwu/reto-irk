import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import BlankScene from "../../components/Expedition/BlankScene.jsx";
import Button from "../../components/Expedition/Button.jsx";
import CatalogBlank from "../../components/Expedition/CatalogBlank.jsx";
import DinoName from "../../components/Expedition/DinoName.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import Editions from "../../components/Expedition/Editions.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import GameFilter from "../../components/Expedition/GameFilter.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import Picture from "../../components/Expedition/Picture.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import Toolbar from "../../components/Expedition/Toolbar.jsx";
import { useLatestLoad } from "../../hooks/useLatestLoad.js";
import { useI18n } from "../../i18n";
import { loadAllMapRelations } from "../../services/catalogRelations.js";
import { dinoService } from "../../services/dinoService";
import { mapService } from "../../services/mapService";
import { countLabel } from "../../utils/countLabel.js";
import { gameFilterFrom, WIDEST_GAME } from "../../utils/gameLabels";
import { byName, listAll, matchesText } from "../../utils/listing.js";
import { getStoredPageFilters, savePageFilters } from "../../utils/pageFilters";
import { isAvailableInGame, itemsInGame } from "../../utils/records.js";
import DinoDialog from "./DinoDialog.jsx";
import DinoDossier, { Habitats } from "./DinoDossier.jsx";
import DinosSkeleton from "./DinosSkeleton.jsx";

const INLINE_MAPS_QUERY = "(max-width: 900px)";

const fetchDinos = async () => (await listAll(dinoService.list)).sort(byName);

async function fetchHabitats() {
  const maps = (await listAll(mapService.list)).sort(byName);
  const relations = await loadAllMapRelations(maps);
  const mapsByDino = new Map();

  for (const map of maps) {
    for (const dino of relations.get(map.id)?.dinos ?? []) {
      mapsByDino.set(dino.id, [...(mapsByDino.get(dino.id) || []), map]);
    }
  }

  return { mapsByDino, failed: maps.some((map) => !relations.get(map.id)) };
}

export default function DinosPage() {
  const { t } = useI18n();
  const [storedFilters] = useState(() =>
    getStoredPageFilters("dinos", { search: "", gameFilter: "" })
  );
  const [search, setSearch] = useState(storedFilters.search);
  const [gameFilter, setGameFilter] = useState(() => gameFilterFrom(storedFilters.gameFilter));
  const [dinos, setDinos] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [habitats, setHabitats] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [rowEnd, setRowEnd] = useState(-1);
  const [form, setForm] = useState(null);
  const gridRef = useRef(null);
  const inlineMapsRef = useRef(null);
  const savedIdRef = useRef(null);

  const visible = useMemo(
    () => itemsInGame(dinos || [], gameFilter).filter((dino) => matchesText(dino.name, search)),
    [dinos, search, gameFilter]
  );
  const selected = visible.find((dino) => dino.id === selectedId) || visible[0];
  const openIndex = visible.findIndex((dino) => dino.id === openId);

  const showDinos = useCallback((data) => {
    setDinos(data);
    setLoadError(null);
  }, []);
  const showLoadError = useCallback((err) => setLoadError(err.message || ""), []);
  const loadDinos = useLatestLoad(fetchDinos, showDinos, showLoadError);

  const showHabitatsError = useCallback(
    () => setHabitats({ mapsByDino: new Map(), failed: true }),
    []
  );
  const loadHabitats = useLatestLoad(fetchHabitats, setHabitats, showHabitatsError);

  useEffect(() => {
    loadDinos();
    loadHabitats();
  }, [loadDinos, loadHabitats]);

  useEffect(() => {
    savePageFilters("dinos", { search, gameFilter });
  }, [search, gameFilter]);

  useEffect(() => {
    const narrow = window.matchMedia(INLINE_MAPS_QUERY);
    const closeMaps = () => setOpenId(null);

    narrow.addEventListener("change", closeMaps);
    return () => narrow.removeEventListener("change", closeMaps);
  }, []);

  useLayoutEffect(() => {
    if (openIndex < 0 || !gridRef.current) {
      return undefined;
    }

    const grid = gridRef.current;
    let width = grid.clientWidth;

    function placeMaps() {
      const panel = inlineMapsRef.current;
      if (panel) {
        panel.style.display = "none";
      }

      const cards = grid.querySelectorAll(":scope > .creature");
      let last = openIndex;
      while (cards[last + 1]?.offsetTop === cards[openIndex].offsetTop) {
        last += 1;
      }

      if (panel) {
        panel.style.display = "";
      }
      setRowEnd(last);
    }

    placeMaps();
    const observer = new ResizeObserver(() => {
      if (grid.clientWidth !== width) {
        width = grid.clientWidth;
        placeMaps();
      }
    });
    observer.observe(grid);
    return () => observer.disconnect();
  }, [openIndex, visible.length, loadError]);

  useEffect(() => {
    if (openId === null) {
      return undefined;
    }

    const frame = requestAnimationFrame(() =>
      inlineMapsRef.current?.scrollIntoView({ block: "nearest" })
    );
    return () => cancelAnimationFrame(frame);
  }, [openId]);

  useEffect(() => {
    const index = visible.findIndex((dino) => dino.id === savedIdRef.current);
    if (index < 0 || !gridRef.current) {
      return;
    }

    savedIdRef.current = null;
    const editButton = gridRef.current.querySelectorAll(".creature > .edit")[index];
    editButton.focus({ preventScroll: true });
    editButton.closest("article").scrollIntoView({ block: "nearest" });
  }, [visible]);

  function changeSearch(value) {
    setSearch(value);
    setOpenId(null);
  }

  function changeGame(game) {
    setGameFilter(game);
    setOpenId(null);
  }

  function selectDino(id) {
    setSelectedId(id);
    setOpenId((current) =>
      window.matchMedia(INLINE_MAPS_QUERY).matches && current !== id ? id : null
    );
  }

  function retryDinos() {
    setLoadError(null);
    loadDinos();
  }

  function retryHabitats() {
    setHabitats(null);
    loadHabitats();
  }

  function editDino(dino) {
    setForm({ dino });
  }

  function showSaved(saved) {
    setForm(null);
    setDinos((current) => [...current.filter((dino) => dino.id !== saved.id), saved].sort(byName));
    if (!matchesText(saved.name, search)) {
      setSearch("");
    }
    if (!isAvailableInGame(gameFilter, saved.game)) {
      setGameFilter(WIDEST_GAME);
    }
    setSelectedId(saved.id);
    setOpenId(null);
    savedIdRef.current = saved.id;
    retryDinos();
  }

  function removeDeleted() {
    const deletedId = form.dino.id;
    setForm(null);
    setDinos((current) => current.filter((dino) => dino.id !== deletedId));
    setOpenId(null);
    retryDinos();
  }

  function habitatsOf(dino) {
    return {
      maps: habitats ? itemsInGame(habitats.mapsByDino.get(dino.id) || [], gameFilter) : null,
      game: gameFilter,
      failed: Boolean(habitats?.failed),
      onRetry: retryHabitats,
    };
  }

  function renderFilters() {
    return (
      <>
        <GameFilter value={gameFilter} onChange={changeGame} />
        {dinos ? (
          <small className="resultCount">
            {countLabel(t, visible.length, "dinosPage.oneSpecies", "dinosPage.manySpecies")}
          </small>
        ) : null}
      </>
    );
  }

  function renderCard(dino) {
    const chosen = dino.id === selected.id;

    return (
      <article key={dino.id} className={chosen ? "creature chosen" : "creature"}>
        <button
          type="button"
          className="portrait"
          aria-pressed={chosen}
          onClick={() => selectDino(dino.id)}
        >
          <Picture dino={dino} loading="lazy" />
          <span>
            <strong>
              <DinoName name={dino.name} />
            </strong>
            <Editions game={dino.game} compact />
          </span>
        </button>
        <EditButton
          label={t("dinosPage.editItem", { name: dino.name })}
          onClick={() => editDino(dino)}
        />
      </article>
    );
  }

  function renderInlineMaps(dino) {
    return (
      <section
        key="maps"
        ref={inlineMapsRef}
        className="inlineMaps"
        aria-label={t("dinosPage.mapsOf", { name: dino.name })}
      >
        <InactiveTag entity={dino} />
        <Habitats {...habitatsOf(dino)} />
      </section>
    );
  }

  function renderResults() {
    if (loadError !== null) {
      return (
        <StateNotice
          message={loadError || t("dinosPage.loadError")}
          actionLabel={t("common.retry")}
          onAction={retryDinos}
        />
      );
    }

    if (!dinos) {
      return <DinosSkeleton />;
    }

    if (!dinos.length) {
      return (
        <BlankScene
          section="dinos"
          title={t("dinosPage.blank.title")}
          text={t("dinosPage.blank.text")}
        >
          <Button variant="primary" onClick={() => editDino(null)}>
            <ExpeditionIcon name="plus" /> {t("dinosPage.newDino")}
          </Button>
        </BlankScene>
      );
    }

    if (!visible.length) {
      return (
        <CatalogBlank
          section="dinos"
          texts="dinosPage"
          search={search}
          game={gameFilter}
          items={dinos}
          onShowWidest={() => changeGame(WIDEST_GAME)}
          onClearSearch={() => changeSearch("")}
          onCreate={(name) => setForm({ dino: null, name })}
        />
      );
    }

    return (
      <div className="bestiary">
        <div className="grid" ref={gridRef}>
          {visible.flatMap((dino, index) =>
            openIndex >= 0 && index === rowEnd
              ? [renderCard(dino), renderInlineMaps(visible[openIndex])]
              : [renderCard(dino)]
          )}
        </div>
        <DinoDossier dino={selected} onEdit={editDino} {...habitatsOf(selected)} />
      </div>
    );
  }

  return (
    <ExpeditionLayout>
      <Toolbar
        title={t("dinosPage.title")}
        filters={renderFilters()}
        search={search}
        searchLabel={t("dinosPage.searchLabel")}
        onSearch={changeSearch}
        createLabel={t("dinosPage.newDino")}
        createDisabled={!dinos}
        onCreate={() => editDino(null)}
      />
      <section id="results">{renderResults()}</section>
      <DinoDialog
        open={Boolean(form)}
        dino={form?.dino}
        defaultName={form?.name}
        onSaved={showSaved}
        onDeleted={removeDeleted}
        onClose={() => setForm(null)}
      />
    </ExpeditionLayout>
  );
}
