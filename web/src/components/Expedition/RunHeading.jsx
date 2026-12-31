import { useI18n } from "../../i18n";
import { getGameLabel } from "../../utils/gameLabels";
import { latestTame, progressOf, statusOf } from "../../utils/records.js";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import GameLogo from "./GameLogo.jsx";
import IconButton from "./IconButton.jsx";
import MapPicture from "./MapPicture.jsx";
import Meter from "./Meter.jsx";
import Picture from "./Picture.jsx";

export default function RunHeading({
  challenge,
  map,
  assignments,
  editing = false,
  busy = false,
  endReason = "",
  onLife,
  onRename,
}) {
  const { t } = useI18n();
  const { tamed, total } = progressOf(assignments);
  const lastDino = latestTame(assignments)?.dino;
  const { name, status, game, current_lives: lives } = challenge;
  const canChangeLives = status === "active" && !editing;

  return (
    <section className={`runHeading ${status}`}>
      <MapPicture map={map} className="runMap" />
      {lastDino ? (
        <Picture
          dino={lastDino}
          className="runArt"
          alt={t("challenges.lastTame", { name: lastDino.name })}
        />
      ) : null}
      <div className="runInfo">
        <div className="meta">
          <span className={`status ${status}`}>{t(`status.${statusOf(challenge)}`)}</span>{" "}
          <ExpeditionIcon name="maps" />
          {map?.name || t("common.noMap")} <GameLogo game={game} />
          {getGameLabel(game)}
        </div>
        <div className="person">
          <h1>{name}</h1>
          {editing ? (
            <IconButton icon="edit" label={t("play.rename")} onClick={onRename} />
          ) : null}
        </div>
        <div className="runProgress">
          <b>{t("challenges.tamedCount", { tamed, total })}</b>
          {total ? <Meter value={tamed} max={total} /> : null}
        </div>
        {endReason ? (
          <p className="endReason">
            <ExpeditionIcon name="flag" />
            <span>{endReason}</span>
          </p>
        ) : null}
      </div>
      <div className="livesBox">
        <small>{t(status === "draft" ? "play.initialLives" : "play.teamLives")}</small>
        <div className="person">
          {canChangeLives ? (
            <IconButton
              icon="lifeDown"
              data-life="-1"
              label={t("play.removeLife")}
              disabled={!lives || busy}
              onClick={() => onLife(-1)}
            />
          ) : null}
          <strong className="heart">
            <ExpeditionIcon name="heart" /> {lives}
          </strong>
          {canChangeLives ? (
            <IconButton
              icon="lifeUp"
              data-life="1"
              label={t("play.addLife")}
              onClick={() => onLife(1)}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
