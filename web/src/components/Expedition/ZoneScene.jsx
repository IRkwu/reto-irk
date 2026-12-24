import { useI18n } from "../../i18n";
import { GAME_LABELS } from "../../utils/gameLabels";
import Avatar from "./Avatar.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import GameLogo from "./GameLogo.jsx";
import LevelMark from "./LevelMark.jsx";

export default function ZoneScene({
  title,
  map,
  game,
  player,
  spot,
  emptyText,
  phase = "",
  busy = false,
  picture,
  list,
  footer,
  onClose,
}) {
  const { t } = useI18n();
  const gps = spot?.gps[game];

  return (
    <>
      <div className="pickerHead">
        <h2>{title}</h2>
        <small className="mapTag">
          <ExpeditionIcon name="maps" />
          {map.name}
          <i />
          <GameLogo game={game} />
          {GAME_LABELS[game]}
        </small>
        <button
          type="button"
          className="square"
          aria-label={t("common.close")}
          disabled={busy}
          onClick={onClose}
        >
          <ExpeditionIcon name="close" />
        </button>
      </div>
      <div className={`spotBody ${phase}`.trim()}>
        {picture}
        <div className="spotSide">
          <div className="spotNow" aria-live="polite">
            <Avatar player={player} />
            <div>
              <small>{t("zones.appearsIn", { name: player.name })}</small>
              <strong>{spot?.name || emptyText}</strong>
              <span>
                {spot?.level ? <LevelMark level={spot.level} /> : null}
                {gps ? (
                  <small className="gps">
                    {t("zones.coords", { lat: Math.round(gps[0]), lon: Math.round(gps[1]) })}
                  </small>
                ) : null}
              </span>
            </div>
          </div>
          {list}
        </div>
      </div>
      <div className="actions pickerActions">{footer}</div>
    </>
  );
}
