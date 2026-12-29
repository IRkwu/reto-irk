import { Link } from "react-router-dom";
import Avatar from "../../components/Expedition/Avatar.jsx";
import BannerArt from "../../components/Expedition/BannerArt.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import Tames from "../../components/Expedition/Tames.jsx";
import TamingSplit from "../../components/Expedition/TamingSplit.jsx";
import { useI18n } from "../../i18n";
import { countLabel } from "../../utils/countLabel.js";
import { bannerOf } from "../../utils/playerBanner.js";
import { leftUncounted, playerStats } from "../../utils/records.js";

const COUNTS = [
  { state: "tamed", oneKey: "playersPage.oneTamed", manyKey: "playersPage.manyTamed" },
  { state: "pending", oneKey: "playersPage.onePending", manyKey: "playersPage.manyPending" },
  { state: "lost", oneKey: "playersPage.oneLost", manyKey: "playersPage.manyLost" },
];

function TamingProgress({ stats }) {
  const { t } = useI18n();
  const { history, percent } = stats;

  if (!history.length) {
    return <p className="muted noGames">{t("playersPage.noGames")}</p>;
  }

  return (
    <>
      <div className="completion">
        <span>{t("playersPage.tamingProgress")}</span>
        <b>{percent === null ? "—" : t("playersPage.percent", { value: percent })}</b>
      </div>
      <TamingSplit stats={stats} />
      <div className="splitCounts">
        {COUNTS.map(({ state, oneKey, manyKey }) => (
          <span key={state} className={`${state}Tone`}>
            <small>{countLabel(t, stats[state], oneKey, manyKey)}</small>
            <b>{stats[state]}</b>
          </span>
        ))}
      </div>
    </>
  );
}

function PlayerSummary({ playerId, records, selectedRecord }) {
  const { t } = useI18n();
  const stats = playerStats(selectedRecord ? [selectedRecord] : records, playerId);

  return (
    <>
      <TamingProgress stats={stats} />
      {selectedRecord && leftUncounted(selectedRecord.challenge, stats.objectives) ? (
        <p className="voidNote">{t("playersPage.voidNote")}</p>
      ) : null}
      {selectedRecord ? (
        <Tames assignments={stats.objectives} />
      ) : (
        <dl>
          <div>
            <dt>{t("playersPage.playedChallenges")}</dt>
            <dd>{stats.history.length}</dd>
          </div>
          <div>
            <dt>{t("playersPage.completedChallenges")}</dt>
            <dd>{stats.completed}</dd>
          </div>
          <div className={stats.lostRounds ? "lostRow" : undefined}>
            <dt>{t("playersPage.lostChallenges")}</dt>
            <dd>{stats.lostRounds}</dd>
          </div>
        </dl>
      )}
    </>
  );
}

export default function PlayerCard({ player, records, selectedRecord, notice, onEdit }) {
  const { t } = useI18n();
  const { id, name } = player;
  const banner = bannerOf(player);

  return (
    <article className="survivor">
      <div className={`identity ${banner.tone}`}>
        <div>
          <Avatar player={player} />
          <h2>{name}</h2>
          <InactiveTag entity={player} />
        </div>
        <BannerArt banner={banner} className="companion" />
      </div>
      <div className="summaryStats">
        {records ? (
          <PlayerSummary playerId={id} records={records} selectedRecord={selectedRecord} />
        ) : (
          notice
        )}
      </div>
      <div className="profileActions">
        <Link
          to={{
            pathname: `/players/${id}`,
            search: selectedRecord ? `?challenge=${selectedRecord.challenge.id}` : "",
          }}
          aria-label={t("playersPage.viewProfileOf", { name })}
        >
          {t("playersPage.viewProfile")} <ExpeditionIcon name="go" />
        </Link>
        <EditButton label={t("playersPage.editItem", { name })} onClick={() => onEdit(player)} />
      </div>
    </article>
  );
}
