import Avatar from "../../components/Expedition/Avatar.jsx";
import DinoName from "../../components/Expedition/DinoName.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import Picture from "../../components/Expedition/Picture.jsx";
import { useI18n } from "../../i18n";
import { dayOf, eventKind, lifeChange, livesNote, minutesAgo } from "../../utils/challengeEvents.js";

const LOCALES = { es: "es-CL", en: "en-US" };
const NOTE_ICONS = { start: "challenges", done: "check", cancel: "close" };

export function DayName({ value }) {
  const { t, language } = useI18n();
  const day = dayOf(value);

  return day === "older"
    ? new Date(value).toLocaleDateString(LOCALES[language])
    : t(`activity.${day}`);
}

export function EventTime({ value, short = false }) {
  const { t, language } = useI18n();
  const locale = LOCALES[language];
  const date = new Date(value);
  const minutes = short ? null : minutesAgo(date);

  function label() {
    if (minutes !== null) {
      return minutes ? t("activity.minutesAgo", { count: minutes }) : t("activity.now");
    }
    const clock = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);

    return short || dayOf(date) === "today" ? (
      clock
    ) : (
      <>
        <DayName value={value} /> · {clock}
      </>
    );
  }

  return (
    <time dateTime={date.toISOString()} title={date.toLocaleString(locale)}>
      {label()}
    </time>
  );
}

export function EventTitle({ event, dino }) {
  const { t } = useI18n();

  if (dino) {
    return <DinoName name={dino.name} />;
  }
  return <span>{t(`activity.events.${eventKind(event)}`)}</span>;
}

export default function LogRow({ event, participants, dinosById, short = false }) {
  const { t } = useI18n();
  const kind = eventKind(event);
  const life = lifeChange(event);
  const participant = participants.find((item) => item.id === event.player_id);
  const dino = dinosById.get(event.dino_id);
  const title = <EventTitle event={event} dino={dino} />;
  const time = <EventTime value={event.created_at} short={short} />;

  function note() {
    if (!participant) {
      const { key, lives } = livesNote(event);
      return t(`activity.notes.${key}`, { lives });
    }
    const { name } = participant.player;
    return kind === "untame" ? t("activity.untamedBy", { name }) : name;
  }

  if (!event.dino_id) {
    return (
      <li className={`logRow logNote ${kind}`}>
        <span className="logArt">
          <span className="logTag">
            {life ? (
              <>
                <ExpeditionIcon name="heart" />
                {life > 0 ? "+1" : "−1"}
              </>
            ) : (
              <ExpeditionIcon name={NOTE_ICONS[kind]} />
            )}
          </span>
        </span>
        <span className="logText">
          <b>{title}</b>
          <small>{note()}</small>
        </span>
        {time}
      </li>
    );
  }

  return (
    <li className={`logRow ${kind}`}>
      <span className="logArt">
        <Picture dino={dino} />
      </span>
      <span className="logText">
        <b>{title}</b>
        <small>
          {participant ? <Avatar player={participant.player} /> : null}
          {note()}
        </small>
      </span>
      {time}
    </li>
  );
}
