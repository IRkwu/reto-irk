import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Avatar from "../../components/Expedition/Avatar.jsx";
import BannerArt from "../../components/Expedition/BannerArt.jsx";
import Button from "../../components/Expedition/Button.jsx";
import ChallengeChoice from "../../components/Expedition/ChallengeChoice.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import NotFoundNotice from "../../components/Expedition/NotFoundNotice.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import PlayerDialog from "../../components/Expedition/PlayerDialog.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import TamingSplit from "../../components/Expedition/TamingSplit.jsx";
import { useChallengeRecords } from "../../hooks/useChallengeRecords.js";
import { useLatestLoad } from "../../hooks/useLatestLoad.js";
import { useI18n } from "../../i18n";
import { playerService } from "../../services/playerService";
import { isMissing } from "../../utils/apiErrors.js";
import { countLabel } from "../../utils/countLabel.js";
import { indexById } from "../../utils/formatters";
import { bannerOf } from "../../utils/playerBanner.js";
import { countShown, playerStats, roundsWith, TAMING_STATES } from "../../utils/records.js";
import HistoryBlank from "./HistoryBlank.jsx";
import ProfileSkeleton from "./ProfileSkeleton.jsx";
import RoundCard from "./RoundCard.jsx";

const DINO_FILTERS = ["all", "pending", "lost"];

function ProfileSummary({ player, stats }) {
  const { language, t } = useI18n();
  const banner = bannerOf(player);
  const percentFormat = new Intl.NumberFormat(language, {
    style: "percent",
    maximumFractionDigits: 2,
  });

  function rate(count) {
    return stats.total ? percentFormat.format(count / stats.total) : "—";
  }

  return (
    <section className="profileSummary" aria-label={t("profile.summaryLabel")}>
      <div className={`profileArt ${banner.tone}`}>
        <BannerArt banner={banner} className="companion" />
        <Avatar player={player} />
        <h1>
          {player.name} <InactiveTag entity={player} />
        </h1>
        {stats ? (
          <span>{countLabel(t, stats.species, "profile.oneSpecies", "profile.manySpecies")}</span>
        ) : null}
      </div>
      <div className="career">
        <h2>
          <ExpeditionIcon name="challenges" /> {t("nav.challenges")}
        </h2>
        {stats ? (
          <dl>
            <div>
              <dt>{t("profile.played")}</dt>
              <dd>{stats.history.length}</dd>
            </div>
            <div>
              <dt>{t("profile.active")}</dt>
              <dd>{stats.active}</dd>
            </div>
            <div>
              <dt>{t("profile.completed")}</dt>
              <dd>{stats.completed}</dd>
            </div>
            <div className={stats.lostRounds ? "lostRow" : undefined}>
              <dt>{t("profile.lost")}</dt>
              <dd>{stats.lostRounds}</dd>
            </div>
            {stats.cancelled ? (
              <div>
                <dt>{t("profile.cancelled")}</dt>
                <dd>{stats.cancelled}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </div>
      <div className="taming">
        <h2>
          <ExpeditionIcon name="dinos" /> {t("profile.dinos")}
        </h2>
        {stats ? (
          <>
            <TamingSplit stats={stats} />
            <dl>
              {TAMING_STATES.map((state) => (
                <div key={state} className={`${state}Tone`}>
                  <dt>{t(`profile.${state}`)}</dt>
                  <dd>
                    {stats[state]} <span>{rate(stats[state])}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : null}
      </div>
    </section>
  );
}

function PlayerProfile({ playerId }) {
  const { language, t } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [player, setPlayer] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [dinoFilter, setDinoFilter] = useState("all");
  const [editing, setEditing] = useState(false);
  const { records, maps, busy, error, reload } = useChallengeRecords();

  const mapsById = useMemo(() => indexById(maps), [maps]);
  const stats = busy || error ? null : playerStats(records, Number(playerId));
  const history = stats?.history || [];
  const selected = history.find(
    ({ record }) => String(record.challenge.id) === searchParams.get("challenge")
  );
  const scope = selected ? [selected] : history;
  const filtered = {
    pending: roundsWith(scope, "pending"),
    lost: roundsWith(scope, "lost", stats?.lostDinoIds),
  };
  const rounds =
    filtered[dinoFilter] || scope.map((entry) => ({ ...entry, shown: entry.objectives }));

  const fetchPlayer = useCallback(() => playerService.get(playerId), [playerId]);
  const showPlayer = useCallback((data) => {
    setPlayer(data);
    setLoadError(null);
  }, []);
  const showLoadError = useCallback((err) => setLoadError(err), []);
  const load = useLatestLoad(fetchPlayer, showPlayer, showLoadError);

  useEffect(() => {
    load();
  }, [load]);

  const selectedSearch = selected ? `?challenge=${selected.record.challenge.id}` : "";
  const playersLink = {
    pathname: "/players",
    search: stats ? selectedSearch : searchParams.toString(),
  };

  function chooseChallenge(id) {
    setSearchParams(id === null ? {} : { challenge: String(id) }, { replace: true });
  }

  function retryPlayer() {
    setLoadError(null);
    load();
  }

  function showSaved(saved) {
    setEditing(false);
    setPlayer(saved);
  }

  function leaveDeleted() {
    navigate("/players", { replace: true });
  }

  function showAllDinos() {
    setDinoFilter("all");
    document.querySelector(".historyTools .prefOptions button")?.focus({ preventScroll: true });
  }

  function renderNoRounds() {
    return (
      <HistoryBlank
        companion={bannerOf(player).dino}
        title={t("profile.noRounds")}
        text={t("profile.noRoundsHint", { name: player.name })}
      >
        <Button variant="primary" to="/">
          {t("notFound.goToChallenges")}
        </Button>
      </HistoryBlank>
    );
  }

  function renderNoShownDinos() {
    const tames = scope.flatMap(({ objectives }) =>
      objectives.filter(({ state }) => state === "tamed")
    );
    const pendingCount = countShown(filtered.pending, "pending");
    const lostCount = countShown(filtered.lost, "lost");
    const facts = [
      `${tames.length} ${countLabel(t, tames.length, "playersPage.oneTamed", "playersPage.manyTamed")}`,
    ];
    if (pendingCount) {
      facts.push(
        `${pendingCount} ${countLabel(t, pendingCount, "playersPage.onePending", "playersPage.manyPending")}`
      );
    }
    if (lostCount) {
      facts.push(
        `${lostCount} ${countLabel(t, lostCount, "playersPage.oneLost", "playersPage.manyLost")}`
      );
    }
    const [{ record }] = scope;

    return (
      <HistoryBlank
        companion={bannerOf(player).dino}
        map={mapsById.get(record.challenge.map_id)}
        tames={tames}
        title={t(dinoFilter === "pending" ? "profile.noPending" : "profile.noLost")}
        text={
          <>
            {t("profile.factsIn", { facts: new Intl.ListFormat(language).format(facts) })}{" "}
            {scope.length === 1 ? (
              <b>{record.challenge.name}</b>
            ) : (
              t("playersPage.manyChallenges", { count: scope.length })
            )}
            .
          </>
        }
      >
        <Button variant="outline" onClick={showAllDinos}>
          {t("profile.showAllDinos")}
        </Button>
      </HistoryBlank>
    );
  }

  function renderRounds() {
    if (error) {
      return (
        <StateNotice
          message={t("playersPage.statsError")}
          actionLabel={t("common.retry")}
          onAction={reload}
        />
      );
    }

    if (!rounds.length) {
      return history.length ? renderNoShownDinos() : renderNoRounds();
    }

    return rounds.map(({ record, objectives, shown }) => (
      <RoundCard
        key={record.challenge.id}
        challenge={record.challenge}
        map={mapsById.get(record.challenge.map_id)}
        objectives={objectives}
        shown={shown}
      />
    ));
  }

  function renderProfile() {
    if (loadError) {
      return (
        <StateNotice
          message={loadError.message || t("profile.loadError")}
          actionLabel={t("common.retry")}
          onAction={retryPlayer}
        />
      );
    }

    if (!player || (!stats && !error)) {
      return <ProfileSkeleton />;
    }

    return (
      <>
        <ProfileSummary player={player} stats={stats} />
        <div className="historyTools">
          <h2>{t("profile.history")}</h2>
          {history.length ? (
            <>
              <ChallengeChoice
                records={history.map(({ record }) => record)}
                mapsById={mapsById}
                selectedId={selected?.record.challenge.id}
                allowAll
                onChange={chooseChallenge}
              />
              <OptionGroup
                className="prefOptions states"
                label={t("profile.historyFilter")}
                options={DINO_FILTERS.map((id) => ({
                  id,
                  content:
                    id === "all" ? (
                      t("profile.filterAll")
                    ) : (
                      <>
                        {t(`profile.${id}`)} <span>{countShown(filtered[id], id)}</span>
                      </>
                    ),
                }))}
                value={dinoFilter}
                onChange={setDinoFilter}
              />
            </>
          ) : null}
        </div>
        <div className="history">{renderRounds()}</div>
      </>
    );
  }

  if (isMissing(loadError)) {
    return (
      <ExpeditionLayout>
        <NotFoundNotice
          title={t("profile.missing.title")}
          text={t("profile.missing.text")}
          to="/players"
          icon="players"
          linkLabel={t("profile.missing.action")}
        />
      </ExpeditionLayout>
    );
  }

  return (
    <ExpeditionLayout>
      <div className="profileTop">
        <Link to={playersLink}>
          <ExpeditionIcon name="go" /> {t("nav.players")}
        </Link>
        {player && !loadError ? (
          <EditButton
            label={t("playersPage.editItem", { name: player.name })}
            onClick={() => setEditing(true)}
          />
        ) : null}
      </div>
      {renderProfile()}
      <PlayerDialog
        open={editing}
        player={player}
        onSaved={showSaved}
        onDeleted={leaveDeleted}
        onClose={() => setEditing(false)}
      />
    </ExpeditionLayout>
  );
}

export default function PlayerProfilePage() {
  const { playerId } = useParams();

  return <PlayerProfile key={playerId} playerId={playerId} />;
}
