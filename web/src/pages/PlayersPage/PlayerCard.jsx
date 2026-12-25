import { Link } from "react-router-dom";
import Avatar from "../../components/Expedition/Avatar.jsx";
import BannerArt from "../../components/Expedition/BannerArt.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import Tames from "../../components/Expedition/Tames.jsx";
import { useI18n } from "../../i18n";
import { bannerOf } from "../../utils/playerBanner.js";
import { playerStats } from "../../utils/records.js";

function TamingProgress({ stats }) {
  const { t } = useI18n();
  const { tamed, total, percent } = stats;

  if (!total) {
    return <p className="muted noGames">{t("playersPage.noGames")}</p>;
  }

  const notTamed = total - tamed;

  return (
    <>
      <div className="completion">
        <span>{t("playersPage.tamingProgress")}</span>
        <b>{t("playersPage.percent", { value: percent })}</b>
      </div>
      <progress aria-label={t("playersPage.tamingProgress")} max={total} value={tamed} />
      <div className="breakdown">
        <span>
          <b>{tamed}</b> {t(tamed === 1 ? "playersPage.oneTamed" : "playersPage.manyTamed")}
        </span>
        <span>
          <b>{notTamed}</b>{" "}
          {t(notTamed === 1 ? "playersPage.oneNotTamed" : "playersPage.manyNotTamed")}
        </span>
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
