import { useRef, useState } from "react";
import Avatar from "../../components/Expedition/Avatar.jsx";
import Button from "../../components/Expedition/Button.jsx";
import Dialog from "../../components/Expedition/Dialog.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import Note from "../../components/Expedition/Note.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import { useI18n } from "../../i18n";
import { filterEvents, groupByDay } from "../../utils/challengeEvents.js";
import LogRow, { DayName } from "./LogRow.jsx";

function HistoryContent({ events, participants, dinosById }) {
  const { t } = useI18n();
  const [who, setWho] = useState("all");
  const logRef = useRef(null);
  const days = groupByDay(filterEvents(events, who));
  const count = (id) => <small>{filterEvents(events, id).length}</small>;
  const options = [
    {
      id: "all",
      content: (
        <>
          {t("activity.all")} {count("all")}
        </>
      ),
    },
    ...participants.map((participant) => ({
      id: participant.id,
      content: (
        <>
          <Avatar player={participant.player} />
          {participant.player.name} {count(participant.id)}
        </>
      ),
    })),
    {
      id: "lives",
      content: (
        <>
          <ExpeditionIcon name="heart" />
          {t("activity.lives")} {count("lives")}
        </>
      ),
    },
  ];

  function show(id) {
    setWho(id);
    logRef.current.scrollTop = 0;
  }

  return (
    <>
      <OptionGroup
        className="chips logFilter"
        label={t("activity.filter")}
        options={options}
        value={who}
        onChange={show}
      />
      <div className="log" ref={logRef}>
        {days.length ? (
          days.map((day) => (
            <section className="logDay" key={day.events[0].id}>
              <h3>
                <DayName value={day.date} />
              </h3>
              <ol className="logRows">
                {day.events.map((event) => (
                  <LogRow
                    key={event.id}
                    event={event}
                    participants={participants}
                    dinosById={dinosById}
                    short
                  />
                ))}
              </ol>
            </section>
          ))
        ) : who === "all" ? (
          <Note icon="history" title={t("activity.empty")} text={t("activity.emptyHint")} />
        ) : (
          <Note icon="history" title={t("activity.noFiltered")}>
            <Button onClick={() => show("all")}>
              {t("activity.showAll")}
            </Button>
          </Note>
        )}
      </div>
    </>
  );
}

export default function HistoryDialog({ open, events, participants, dinosById, onClose }) {
  const { t } = useI18n();

  return (
    <Dialog open={open} title={t("activity.historyTitle")} onClose={onClose}>
      <HistoryContent events={events} participants={participants} dinosById={dinosById} />
    </Dialog>
  );
}
