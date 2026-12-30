import Avatar from "../../components/Expedition/Avatar.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import Note from "../../components/Expedition/Note.jsx";
import Picture from "../../components/Expedition/Picture.jsx";
import { useI18n } from "../../i18n";
import { eventKind, recentEvents } from "../../utils/challengeEvents.js";
import { bannerOf } from "../../utils/playerBanner.js";
import { eventNote } from "./eventNote.js";
import LogRow, { EventTime, EventTitle } from "./LogRow.jsx";

const CARD_TONES = {
  up: "forest",
  down: "blood",
  start: "abyss",
  done: "forest",
  cancel: "blood",
  lost: "blood",
};
const CARD_ICONS = {
  up: "lifeUp",
  down: "lifeDown",
  start: "challenges",
  done: "check",
  cancel: "close",
  lost: "close",
};

const FULL_COUNT = 4;

export default function ActivitySpotlight({ events, participants, dinosById, map }) {
  const { t } = useI18n();
  const recent = recentEvents(events, FULL_COUNT);
  const [latest] = recent;

  if (!latest) {
    return <Note icon="history" title={t("activity.empty")} text={t("activity.emptyHint")} />;
  }

  const kind = eventKind(latest);
  const participant = participants.find((item) => item.id === latest.player_id);
  const dino = dinosById.get(latest.dino_id);
  const tone = participant ? bannerOf(participant.player).tone : CARD_TONES[kind];

  return (
    <div className={recent.length < FULL_COUNT ? "spotlight brief" : "spotlight"}>
      <article className={["lastCatch", kind, tone].filter(Boolean).join(" ")}>
        <MapPicture map={map} className="catchMap" />
        {latest.dino_id ? (
          <Picture dino={dino} className="catchArt" />
        ) : (
          <span className="catchArt catchIcon">
            <ExpeditionIcon name={CARD_ICONS[kind]} />
          </span>
        )}
        <div>
          {participant ? <Avatar player={participant.player} /> : null}
          <h4>
            <EventTitle event={latest} dino={dino} />
          </h4>
          <p>
            {kind === "tame" && participant
              ? t("activity.latestTame", { name: participant.player.name })
              : eventNote(latest, participant, t)}
          </p>
          <EventTime value={latest.created_at} />
        </div>
      </article>
      {recent.length > 1 ? (
        <ol className="logRows">
          {recent.map((event) => (
            <LogRow
              key={event.id}
              event={event}
              participants={participants}
              dinosById={dinosById}
            />
          ))}
        </ol>
      ) : null}
    </div>
  );
}
