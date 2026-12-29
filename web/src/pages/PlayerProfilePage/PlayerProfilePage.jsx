import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Avatar from "../../components/Expedition/Avatar.jsx";
import BannerArt from "../../components/Expedition/BannerArt.jsx";
import ChallengeChoice from "../../components/Expedition/ChallengeChoice.jsx";
import Checkbox from "../../components/Expedition/Checkbox.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import NotFoundNotice from "../../components/Expedition/NotFoundNotice.jsx";
import Note from "../../components/Expedition/Note.jsx";
import PlayerDialog from "../../components/Expedition/PlayerDialog.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useChallengeRecords } from "../../hooks/useChallengeRecords.js";
import { useLatestLoad } from "../../hooks/useLatestLoad.js";
import { useI18n } from "../../i18n";
import { playerService } from "../../services/playerService";
import { isMissing } from "../../utils/apiErrors.js";
import { countLabel } from "../../utils/countLabel.js";
import { indexById } from "../../utils/formatters";
import { bannerOf } from "../../utils/playerBanner.js";
import { pendingRounds, playerStats } from "../../utils/records.js";
import RoundCard from "./RoundCard.jsx";

function ProfileSummary({ player, stats }) {
  const { language, t } = useI18n();
  const banner = bannerOf(player);
  const percentFormat = new Intl.NumberFormat(language, {
    style: "percent",
    maximumFractionDigits: 2,
  });
  const notTamed = stats ? stats.total - stats.tamed : 0;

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
          </dl>
        ) : null}
      </div>
      <div className="taming">
        <h2>
          <ExpeditionIcon name="dinos" /> {t("profile.assignedDinos")}{" "}
          {stats ? <b>{stats.total}</b> : null}
        </h2>
        {stats ? (
          <>
            <div className="ratio" aria-hidden="true">
              {stats.total ? (
                <span style={{ width: `${(100 * stats.tamed) / stats.total}%` }} />
              ) : null}
            </div>
            <dl>
              <div>
                <dt>{t("profile.tamed")}</dt>
                <dd>
                  {stats.tamed} <span>{rate(stats.tamed)}</span>
                </dd>
              </div>
              <div>
                <dt>{t("profile.notTamed")}</dt>
                <dd>
                  {notTamed} <span>{rate(notTamed)}</span>
                </dd>
              </div>
              <div>
                <dt>{t("profile.pendingInActive")}</dt>
                <dd>{stats.pending}</dd>
              </div>
            </dl>
          </>
        ) : null}
      </div>
    </section>
  );
}

function PlayerProfile({ playerId }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [player, setPlayer] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [editing, setEditing] = useState(false);
  const { records, maps, busy, error, reload } = useChallengeRecords();

  const mapsById = useMemo(() => indexById(maps), [maps]);
  const stats = busy || error ? null : playerStats(records, Number(playerId));
  const history = stats?.history || [];
  const selected = history.find(
    ({ record }) => String(record.challenge.id) === searchParams.get("challenge")
  );
  const scope = selected ? [selected] : history;
  const rounds = pendingOnly ? pendingRounds(scope) : scope;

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

  function renderRounds() {
    if (!stats) {
      return error ? (
        <StateNotice
          kind="error"
          message={t("playersPage.statsError")}
          actionLabel={t("common.retry")}
          onAction={reload}
        />
      ) : (
        <StateNotice kind="loading" />
      );
    }

    if (!rounds.length) {
      return pendingOnly ? (
        <Note icon="check" title={t("profile.noPending")} />
      ) : (
        <Note icon="challenges" title={t("profile.noRounds")} text={t("profile.noRoundsHint")}>
          <Link to="/">{t("notFound.goToChallenges")}</Link>
        </Note>
      );
    }

    return rounds.map(({ record, objectives }) => (
      <RoundCard
        key={record.challenge.id}
        challenge={record.challenge}
        map={mapsById.get(record.challenge.map_id)}
        objectives={objectives}
        pendingOnly={pendingOnly}
      />
    ));
  }

  function renderProfile() {
    if (loadError) {
      return (
        <StateNotice
          kind="error"
          message={loadError.message || t("profile.loadError")}
          actionLabel={t("common.retry")}
          onAction={retryPlayer}
        />
      );
    }

    if (!player) {
      return <StateNotice kind="loading" />;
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
                onChange={chooseChallenge}
              />
              <Checkbox id="pendingOnly" checked={pendingOnly} onChange={setPendingOnly}>
                {t("profile.pendingOnly")}
              </Checkbox>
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
