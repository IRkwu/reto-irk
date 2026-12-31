import { useI18n } from "../../i18n";
import { countLabel } from "../../utils/countLabel.js";
import ExpeditionIcon from "../Expedition/ExpeditionIcon.jsx";
import { AlertHeart, InkHeart } from "./OverlayInk.jsx";
import { OverlayDino, OverlayFace } from "./OverlayPictures.jsx";

const GOOD_KINDS = ["dino_tamed", "life_increased"];

function AlertDetail({ event, isOriginal, showsLives }) {
  const { t } = useI18n();
  const lives = showsLives && event.lives_after != null ? countLabel(t, event.lives_after, "overlay.oneLife", "overlay.manyLives") : null;

  if (isOriginal) {
    const rest = [event.dino_name, lives].filter(Boolean).join(" · ");
    return event.player_name || rest ? (
      <span>
        {event.player_name ? <bdi className="ov-who">{event.player_name}</bdi> : null}
        {event.player_name && rest ? " · " : null}
        {rest}
      </span>
    ) : null;
  }
  if (!event.dino_name) {
    return lives ? (
      <span>
        {t("overlay.left")} <em>{lives}</em>
      </span>
    ) : null;
  }
  if (!event.player_name && !lives) {
    return null;
  }
  return (
    <span>
      {event.player_name ? (
        <>
          {t(event.event_type === "dino_tamed" ? "overlay.tamedBy" : "overlay.undoneBy")} <em className="ov-who">{event.player_name}</em>
        </>
      ) : null}
      {event.player_name && lives ? <u> · </u> : null}
      {lives ? <q>{lives}</q> : null}
    </span>
  );
}

export default function OverlayAlert({ alert, style, showsLives, overlay }) {
  const { t } = useI18n();
  const { event } = alert;
  const isOriginal = style === "original";
  const isCard = style === "primitive";
  const player = overlay.players.find((item) => item.id_player === event.id_player);
  const className = [
    "ov-alert ov-plate",
    GOOD_KINDS.includes(event.event_type) ? "ov-good" : "ov-bad",
    event.dino_name ? null : "ov-no-photo",
    alert.leaving ? "ov-leaving" : null,
    alert.leaving || alert.still ? null : "ov-entering",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      {isCard ? (
        <s>
          {event.dino_name ? (
            `${overlay.completed_dinos_count}/${overlay.total_dinos_count}`
          ) : (
            <ExpeditionIcon name="heart" size={24} filled />
          )}
        </s>
      ) : null}
      <figure>
        {event.dino_name ? (
          <OverlayDino style={style} name={event.dino_name} imageUrl={event.dino_image_url} />
        ) : (
          <>
            {style === "expedition" ? <InkHeart kind={event.event_type} /> : null}
            {isCard ? (
              <>
                <ExpeditionIcon name="heart" size={24} filled />
                <strong>{event.event_type === "life_increased" ? "+1" : "−1"}</strong>
              </>
            ) : null}
            {style !== "expedition" && !isCard ? <AlertHeart style={style} kind={event.event_type} /> : null}
          </>
        )}
      </figure>
      {isCard && event.player_name ? (
        <OverlayFace playerId={event.id_player} name={event.player_name} iconUrl={player?.player_icon_url} />
      ) : null}
      <div>
        <i>{t(`overlay.short.${event.event_type}`)}</i>
        <b>{isOriginal || !event.dino_name ? t(`overlay.kinds.${event.event_type}`) : event.dino_name}</b>
        <AlertDetail event={event} isOriginal={isOriginal} showsLives={showsLives} />
      </div>
    </div>
  );
}
