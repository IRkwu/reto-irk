import Avatar from "../../components/Expedition/Avatar.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import Picture from "../../components/Expedition/Picture.jsx";
import { useI18n } from "../../i18n";
import { splitSpotlight } from "../../utils/challengeEvents.js";
import { bannerOf } from "../../utils/playerBanner.js";
import LogRow, { EventTime, EventTitle } from "./LogRow.jsx";

export default function ActivitySpotlight({ events, participants, dinosById, map }) {
  const { t } = useI18n();
  const { latest, rest } = splitSpotlight(events);
  const rows = (
    <ol className="logRows">
      {rest.map((event) => (
        <LogRow key={event.id} event={event} participants={participants} dinosById={dinosById} />
      ))}
    </ol>
  );

  if (!latest) {
    return events.length ? rows : <p className="muted">{t("activity.empty")}</p>;
  }

  const participant = participants.find((item) => item.id === latest.player_id);
  const dino = dinosById.get(latest.dino_id);

  return (
    <div className="spotlight">
      <article
        className={participant ? `lastCatch ${bannerOf(participant.player).tone}` : "lastCatch"}
      >
        <MapPicture map={map} className="catchMap" />
        <Picture dino={dino} className="catchArt" />
        <div>
          {participant ? <Avatar player={participant.player} /> : null}
          <h4>
            <EventTitle event={latest} dino={dino} />
          </h4>
          {participant ? (
            <p>{t("activity.latestTame", { name: participant.player.name })}</p>
          ) : null}
          <EventTime value={latest.created_at} />
        </div>
      </article>
      {rows}
    </div>
  );
}
