import { useI18n } from "../../i18n";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import Meter from "./Meter.jsx";

export default function ChallengeProgress({ challenge }) {
  const { t } = useI18n();
  const {
    current_lives: lives,
    completed_dinos_count: tamed,
    total_dinos_count: total,
  } = challenge;

  return (
    <>
      <div className="stats">
        <span className="heart">
          <ExpeditionIcon name="heart" />
          {t(lives === 1 ? "challenges.oneLife" : "challenges.manyLives", { count: lives })}
        </span>
        <span>
          <ExpeditionIcon name="dinos" />
          {t("challenges.tamedCount", { tamed, total })}
        </span>
      </div>
      <Meter value={tamed} max={total} />
    </>
  );
}
