import { useCallback, useEffect, useMemo, useState } from "react";
import BlankScene from "../../components/Expedition/BlankScene.jsx";
import Button from "../../components/Expedition/Button.jsx";
import ChooserField from "../../components/Expedition/ChooserField.jsx";
import ClearSearchButton from "../../components/Expedition/ClearSearchButton.jsx";
import CreateNamedButton from "../../components/Expedition/CreateNamedButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import Toolbar from "../../components/Expedition/Toolbar.jsx";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useStaleRequestGuard } from "../../hooks/useStaleRequestGuard";
import { useI18n } from "../../i18n";
import { assignmentService } from "../../services/assignmentService";
import {
  challengePlayerService,
  challengeService,
} from "../../services/challengeService";
import { mapService } from "../../services/mapService";
import { countLabel } from "../../utils/countLabel.js";
import { indexById } from "../../utils/formatters";
import { listAll, mapWithLimit, matchesText, newestFirst, shorten } from "../../utils/listing.js";
import { getStoredPageFilters, savePageFilters } from "../../utils/pageFilters";
import { latestTame, statusOf } from "../../utils/records.js";
import { ExpeditionCard, FeaturedChallenge } from "./ChallengeCards.jsx";
import ChallengesSkeleton from "./ChallengesSkeleton.jsx";
import NewChallengeDialog from "./NewChallengeDialog.jsx";

const STATUS_FILTERS = ["all", "active", "draft", "completed"];
const ENDED_FILTERS = ["lost", "cancelled"];
const PHONE_QUERY = "(max-width: 690px)";

function byStatus(items, status) {
  return status === "all" ? items : items.filter((challenge) => statusOf(challenge) === status);
}

export default function ChallengesPage() {
  const { t } = useI18n();
  const rememberedFilters = getStoredPageFilters("challenges", {
    searchTerm: "",
    statusFilter: "all",
  });
  const [records, setRecords] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [lastDinos, setLastDinos] = useState(() => new Map());
  const [roster, setRoster] = useState({ challengeId: null, participants: [] });
  const [searchTerm, setSearchTerm] = useState(rememberedFilters.searchTerm);
  const [statusFilter, setStatusFilter] = useState(rememberedFilters.statusFilter);
  const [newRun, setNewRun] = useState(null);
  const isPhone = useMediaQuery(PHONE_QUERY);
  const pageGuard = useStaleRequestGuard();
  const rosterGuard = useStaleRequestGuard();

  const challenges = records?.challenges || [];
  const mapsById = useMemo(() => indexById(records?.maps), [records]);
  const matching = challenges.filter(
    (challenge) =>
      matchesText(challenge.name, searchTerm) ||
      matchesText(mapsById.get(challenge.map_id)?.name, searchTerm)
  );
  const filterIds = [
    ...STATUS_FILTERS,
    ...ENDED_FILTERS.filter((status) => byStatus(challenges, status).length),
  ];
  const filter = records && !filterIds.includes(statusFilter) ? "all" : statusFilter;
  const visible = byStatus(matching, filter);
  const featured =
    visible.find((challenge) => challenge.status === "active") ||
    visible.find((challenge) => challenge.status === "completed");
  const others = visible.filter((challenge) => challenge !== featured);
  const featuredId = featured?.id;

  const load = useCallback(async () => {
    const requestId = pageGuard.nextRequestId();
    setRecords(null);
    setLoadError(null);

    try {
      const [challengeData, mapData] = await Promise.all([
        listAll(challengeService.list),
        listAll(mapService.list),
      ]);
      if (!pageGuard.isCurrentRequest(requestId)) {
        return;
      }
      setRecords({ challenges: newestFirst(challengeData), maps: mapData });

      const tamedChallenges = challengeData.filter(
        (challenge) => challenge.status !== "draft" && challenge.completed_dinos_count > 0
      );
      await mapWithLimit(tamedChallenges, 4, async (challenge) => {
        const tame = latestTame(await assignmentService.list(challenge.id).catch(() => []));
        if (tame && pageGuard.isCurrentRequest(requestId)) {
          setLastDinos((current) => new Map(current).set(challenge.id, tame.dino));
        }
      });
    } catch (err) {
      if (pageGuard.isCurrentRequest(requestId)) {
        setLoadError(err.message || "");
      }
    }
  }, [pageGuard]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!featuredId) {
      return;
    }

    const requestId = rosterGuard.nextRequestId();
    challengePlayerService
      .list(featuredId)
      .then((participants) => {
        if (rosterGuard.isCurrentRequest(requestId)) {
          setRoster({
            challengeId: featuredId,
            participants: participants.sort((a, b) => a.position - b.position),
          });
        }
      })
      .catch(() => {});
  }, [featuredId, rosterGuard]);

  useEffect(() => {
    savePageFilters("challenges", { searchTerm, statusFilter: filter });
  }, [searchTerm, filter]);

  const filterOptions = filterIds.map((id) => ({
    id,
    content: (
      <>
        {t(`challenges.filters.${id}`)}
        {records ? (
          <>
            {" "}
            <span>{byStatus(matching, id).length}</span>
          </>
        ) : null}
      </>
    ),
    ...(ENDED_FILTERS.includes(id) ? { "data-filter": "ended" } : {}),
  }));

  function renderFilters() {
    if (!isPhone) {
      return (
        <OptionGroup
          className="prefOptions states"
          options={filterOptions}
          value={filter}
          onChange={setStatusFilter}
        />
      );
    }

    return (
      <ChooserField
        label={t("challenges.filterLabel")}
        items={filterIds.map((id) => ({ id }))}
        selectedId={filter}
        nameOf={({ id }) => t(`challenges.filters.${id}`)}
        renderItem={({ id }) => (
          <>
            <span>{t(`challenges.filters.${id}`)}</span>
            {records ? <span className="pickCount">{byStatus(matching, id).length}</span> : null}
          </>
        )}
        onChange={setStatusFilter}
      />
    );
  }

  function renderNoResults() {
    const query = searchTerm.trim();
    const names = { query: shorten(query) };
    const clearSearch = <ClearSearchButton onClick={() => setSearchTerm("")} />;

    if (!query) {
      return (
        <BlankScene
          section="challenges"
          unknown
          title={t(`challenges.blank.status.${filter}`)}
          text={t(`challenges.blank.statusHint.${filter}`)}
        >
          <Button variant="outline" onClick={() => setStatusFilter("all")}>
            {t("challenges.blank.showAll")}
          </Button>
        </BlankScene>
      );
    }

    if (matching.length) {
      return (
        <BlankScene
          section="challenges"
          unknown
          title={t(`challenges.blank.filtered.${filter}`, names)}
          text={countLabel(
            t,
            matching.length,
            "challenges.blank.elsewhereOne",
            "challenges.blank.elsewhereMany"
          )}
        >
          <Button variant="primary" onClick={() => setStatusFilter("all")}>
            {t("common.searchAll")}
          </Button>
          {clearSearch}
        </BlankScene>
      );
    }

    return (
      <BlankScene
        section="challenges"
        unknown
        title={t("challenges.blank.noMatch", names)}
        text={t("challenges.blank.noMatchHint")}
      >
        {clearSearch}
        <CreateNamedButton query={query} onCreate={(name) => setNewRun({ name })} />
      </BlankScene>
    );
  }

  function renderResults() {
    if (loadError !== null) {
      return (
        <StateNotice
          message={loadError || t("challenges.loadError")}
          actionLabel={t("common.retry")}
          onAction={load}
        />
      );
    }

    if (!records) {
      return <ChallengesSkeleton />;
    }

    if (!challenges.length) {
      return (
        <BlankScene
          section="challenges"
          title={t("challenges.blank.title")}
          text={t("challenges.blank.text")}
        >
          <Button variant="primary" onClick={() => setNewRun({ name: "" })}>
            <ExpeditionIcon name="plus" /> {t("challenges.newChallenge")}
          </Button>
        </BlankScene>
      );
    }

    if (!visible.length) {
      return renderNoResults();
    }

    return (
      <>
        {featured ? (
          <FeaturedChallenge
            challenge={featured}
            map={mapsById.get(featured.map_id)}
            lastDino={lastDinos.get(featured.id)}
            participants={roster.challengeId === featured.id ? roster.participants : []}
          />
        ) : null}
        {others.length ? (
          <div className="expeditions">
            {others.map((challenge) => (
              <ExpeditionCard
                key={challenge.id}
                challenge={challenge}
                map={mapsById.get(challenge.map_id)}
                lastDino={lastDinos.get(challenge.id)}
              />
            ))}
          </div>
        ) : null}
      </>
    );
  }

  return (
    <ExpeditionLayout>
      <Toolbar
        title={t("challenges.title")}
        filters={renderFilters()}
        search={searchTerm}
        searchLabel={t("challenges.searchLabel")}
        onSearch={setSearchTerm}
        createLabel={t("challenges.newChallenge")}
        createDisabled={!records}
        onCreate={() => setNewRun({ name: "" })}
      />
      <section id="results">{renderResults()}</section>
      <NewChallengeDialog
        open={Boolean(newRun)}
        maps={records?.maps || []}
        defaultName={
          newRun?.name || t("challenges.modal.defaultName", { number: challenges.length + 1 })
        }
        onClose={() => setNewRun(null)}
      />
    </ExpeditionLayout>
  );
}
