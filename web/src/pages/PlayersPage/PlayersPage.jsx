import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BlankScene from "../../components/Expedition/BlankScene.jsx";
import ChallengeChoice from "../../components/Expedition/ChallengeChoice.jsx";
import ClearSearchButton from "../../components/Expedition/ClearSearchButton.jsx";
import CreateNamedButton from "../../components/Expedition/CreateNamedButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import PlayerDialog from "../../components/Expedition/PlayerDialog.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import Toolbar from "../../components/Expedition/Toolbar.jsx";
import { useChallengeRecords } from "../../hooks/useChallengeRecords.js";
import { useLatestLoad } from "../../hooks/useLatestLoad.js";
import { useI18n } from "../../i18n";
import { playerService } from "../../services/playerService";
import { countLabel } from "../../utils/countLabel.js";
import { indexById } from "../../utils/formatters";
import { byName, listAll, matchesText, shorten } from "../../utils/listing.js";
import { getStoredPageFilters, savePageFilters } from "../../utils/pageFilters";
import { objectivesOf } from "../../utils/records.js";
import PlayerCard from "./PlayerCard.jsx";

const fetchPlayers = () => listAll(playerService.list);

export default function PlayersPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [storedFilters] = useState(() =>
    getStoredPageFilters("players", { search: "", challengeId: null })
  );
  const [restoredId, setRestoredId] = useState(storedFilters.challengeId);
  const linkedId = searchParams.get("challenge");
  const challengeId = linkedId ?? restoredId;
  const [players, setPlayers] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(storedFilters.search);
  const [form, setForm] = useState(null);
  const { records, maps, busy, error, reload } = useChallengeRecords();

  const mapsById = useMemo(() => indexById(maps), [maps]);
  const loadedRecords = busy || error ? null : records;
  const selectedRecord = records.find(
    ({ challenge }) => String(challenge.id) === challengeId
  );
  const findingRecord = busy && Boolean(challengeId);
  const visible = (players || []).filter(
    (player) =>
      matchesText(player.name, searchTerm) &&
      (!selectedRecord || objectivesOf(selectedRecord, player.id).length)
  );

  const showPlayers = useCallback((data) => {
    setPlayers(data);
    setLoadError(null);
  }, []);
  const showLoadError = useCallback((err) => setLoadError(err.message || ""), []);
  const load = useLatestLoad(fetchPlayers, showPlayers, showLoadError);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!linkedId && restoredId) {
      setSearchParams({ challenge: restoredId }, { replace: true });
    }
  }, [linkedId, restoredId, setSearchParams]);

  useEffect(() => {
    savePageFilters("players", { search: searchTerm, challengeId });
  }, [searchTerm, challengeId]);

  function showChallenge(id) {
    setRestoredId(null);
    setSearchParams(id === null ? {} : { challenge: String(id) }, { replace: true });
  }

  function changeScope(scope) {
    if (scope === "general") {
      showChallenge(null);
    } else if (!selectedRecord && records.length) {
      showChallenge(records[0].challenge.id);
    }
  }

  function retryPlayers() {
    setLoadError(null);
    load();
  }

  function showSaved(saved) {
    const created = !form.player;
    setForm(null);
    setPlayers((current) =>
      [...current.filter((player) => player.id !== saved.id), saved].sort(byName)
    );
    if (created || !matchesText(saved.name, searchTerm)) {
      setSearchTerm("");
    }
    if (created) {
      showChallenge(null);
    }
    retryPlayers();
  }

  function removeDeleted() {
    const deletedId = form.player.id;
    setForm(null);
    setPlayers((current) => current.filter((player) => player.id !== deletedId));
    retryPlayers();
  }

  function renderFilters() {
    return (
      <>
        <OptionGroup
          className="prefOptions"
          label={t("playersPage.statsLabel")}
          options={[
            { id: "general", content: t("playersPage.general") },
            {
              id: "challenge",
              content: t("playersPage.byChallenge"),
              disabled: !records.length && !findingRecord,
            },
          ]}
          value={selectedRecord || findingRecord ? "challenge" : "general"}
          onChange={changeScope}
        />
        {players && !findingRecord ? (
          <small className="resultCount">
            {countLabel(t, visible.length, "playersPage.oneProfile", "playersPage.manyProfiles")}
            {!selectedRecord && loadedRecords ? (
              <span title={t("playersPage.withoutDrafts")}>
                {countLabel(
                  t,
                  loadedRecords.length,
                  "playersPage.oneChallenge",
                  "playersPage.manyChallenges"
                )}
              </span>
            ) : null}
          </small>
        ) : null}
        {selectedRecord ? (
          <ChallengeChoice
            records={records}
            mapsById={mapsById}
            selectedId={selectedRecord.challenge.id}
            onChange={showChallenge}
          />
        ) : null}
      </>
    );
  }

  function renderNoResults() {
    const query = searchTerm.trim();
    const names = { query: shorten(query) };
    const outside = players.filter((player) => matchesText(player.name, query)).length;
    const clearSearch = <ClearSearchButton onClick={() => setSearchTerm("")} />;

    if (!query) {
      return (
        <BlankScene
          section="players"
          unknown
          title={t("playersPage.blank.emptyRun")}
          text={t("playersPage.blank.emptyRunHint")}
        >
          <button type="button" className="outline" onClick={() => showChallenge(null)}>
            {t("playersPage.blank.showAll")}
          </button>
        </BlankScene>
      );
    }

    if (selectedRecord && outside) {
      return (
        <BlankScene
          section="players"
          unknown
          title={t("playersPage.blank.notInRun", names)}
          text={countLabel(
            t,
            outside,
            "playersPage.blank.elsewhereOne",
            "playersPage.blank.elsewhereMany"
          )}
        >
          <button type="button" className="primary" onClick={() => showChallenge(null)}>
            {t("common.searchAll")}
          </button>
          {clearSearch}
        </BlankScene>
      );
    }

    return (
      <BlankScene
        section="players"
        unknown
        title={t("playersPage.blank.noMatch", names)}
        text={t("playersPage.blank.noMatchHint")}
      >
        {clearSearch}
        <CreateNamedButton query={query} onCreate={(name) => setForm({ player: null, name })} />
      </BlankScene>
    );
  }

  function renderResults() {
    if (loadError !== null) {
      return (
        <StateNotice
          kind="error"
          message={loadError || t("playersPage.loadError")}
          actionLabel={t("common.retry")}
          onAction={retryPlayers}
        />
      );
    }

    if (!players || findingRecord) {
      return <StateNotice kind="loading" />;
    }

    if (!players.length) {
      return (
        <BlankScene
          section="players"
          title={t("playersPage.blank.title")}
          text={t("playersPage.blank.text")}
        >
          <button type="button" className="primary" onClick={() => setForm({ player: null })}>
            <ExpeditionIcon name="plus" /> {t("playersPage.newPlayer")}
          </button>
        </BlankScene>
      );
    }

    if (!visible.length) {
      return renderNoResults();
    }

    return (
      <>
        {error ? (
          <StateNotice
            kind="error"
            message={t("playersPage.statsError")}
            actionLabel={t("common.retry")}
            onAction={reload}
          />
        ) : null}
        <div
          className={
            selectedRecord ? `survivors byRun size${selectedRecord.players.length}` : "survivors"
          }
        >
          {visible.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              records={loadedRecords}
              selectedRecord={selectedRecord}
              notice={busy ? <StateNotice kind="loading" /> : null}
              onEdit={(edited) => setForm({ player: edited })}
            />
          ))}
        </div>
      </>
    );
  }

  return (
    <ExpeditionLayout>
      <Toolbar
        title={t("playersPage.title")}
        filters={renderFilters()}
        search={searchTerm}
        searchLabel={t("playersPage.searchLabel")}
        onSearch={setSearchTerm}
        createLabel={t("playersPage.newPlayer")}
        createDisabled={!players}
        onCreate={() => setForm({ player: null })}
      />
      <section id="results">{renderResults()}</section>
      <PlayerDialog
        open={Boolean(form)}
        player={form?.player}
        defaultName={form?.name}
        onSaved={showSaved}
        onDeleted={removeDeleted}
        onClose={() => setForm(null)}
      />
    </ExpeditionLayout>
  );
}
