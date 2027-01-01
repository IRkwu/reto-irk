import Avatar from "../../components/Expedition/Avatar.jsx";
import Button from "../../components/Expedition/Button.jsx";
import ChallengeProgress from "../../components/Expedition/ChallengeProgress.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import GameLogo from "../../components/Expedition/GameLogo.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import ObsButton from "../../components/Expedition/ObsButton.jsx";
import Picture from "../../components/Expedition/Picture.jsx";
import { useI18n } from "../../i18n";
import { getGameLabel } from "../../utils/gameLabels";
import { statusOf } from "../../utils/records.js";

function LastTame({ dino, className }) {
  const { t } = useI18n();

  return dino ? (
    <Picture dino={dino} className={className} alt={t("challenges.lastTame", { name: dino.name })} />
  ) : null;
}

function ChallengeActions({ challenge, children }) {
  const { t } = useI18n();
  const { id, name, status } = challenge;

  return (
    <div className="actions">
      {status !== "draft" ? (
        <Button variant="primary" to={`/challenges/${id}`}>
          {t(status === "active" ? "challenges.continue" : "challenges.summary")}{" "}
          <ExpeditionIcon name="go" />
        </Button>
      ) : null}
      {status === "draft" || status === "active" ? (
        <EditButton label={t("challenges.editName", { name })} to={`/challenges/${id}/edit`} />
      ) : null}
      {status === "active" ? <ObsButton challenge={challenge} /> : null}
      {children}
    </div>
  );
}

export function FeaturedChallenge({ challenge, map, participants }) {
  const { t } = useI18n();

  return (
    <article className="hero">
      <div className="heroArt">
        <MapPicture map={map} className="backmap" />
        <LastTame dino={challenge.last_tamed_dino} className="beast" />
      </div>
      <div className="heroText">
        <h2>{challenge.name}</h2>
        <div className="meta">
          <span className="status">{t(`status.${statusOf(challenge)}`)}</span>{" "}
          <ExpeditionIcon name="maps" />
          {map?.name || t("common.noMap")} <GameLogo game={challenge.game} />
          {getGameLabel(challenge.game)}
        </div>
        <ChallengeProgress challenge={challenge} />
        <ChallengeActions challenge={challenge}>
          {participants.length ? (
            <div className="group">
              {participants.map((participant) => (
                <Avatar key={participant.id} player={participant.player} />
              ))}
            </div>
          ) : null}
        </ChallengeActions>
      </div>
    </article>
  );
}

export function ExpeditionCard({ challenge, map }) {
  const { t } = useI18n();

  return (
    <article className={`expeditionCard ${challenge.status}`}>
      <div className="landscape">
        <MapPicture map={map} className="terrain" />
        <LastTame dino={challenge.last_tamed_dino} className="targetDino" />
        <div>
          <h2>{challenge.name}</h2>
          <div className="location">
            <ExpeditionIcon name="maps" />
            {map?.name || t("common.noMap")}
          </div>
        </div>
      </div>
      <div className="cardDetails">
        <div className="edition">
          <span className={`status ${challenge.status}`}>
            {t(`status.${statusOf(challenge)}`)}
          </span>
          <GameLogo game={challenge.game} />
          {getGameLabel(challenge.game)}
        </div>
        {challenge.total_dinos_count ? (
          <ChallengeProgress challenge={challenge} />
        ) : (
          <p className="muted">{t("challenges.noTargets")}</p>
        )}
        <ChallengeActions challenge={challenge} />
      </div>
    </article>
  );
}
