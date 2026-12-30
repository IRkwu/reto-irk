import { useI18n } from "../../i18n";
import { bannerOf } from "../../utils/playerBanner.js";
import { assignmentsOf, progressOf } from "../../utils/records.js";
import Avatar from "./Avatar.jsx";
import BannerArt from "./BannerArt.jsx";
import DinoName from "./DinoName.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import LoadoutBlank from "./LoadoutBlank.jsx";
import Meter from "./Meter.jsx";
import Picture from "./Picture.jsx";

function ObjectiveTile({ assignment, playerName, editing, canPlay, busy, onTame, onDrop }) {
  const { t } = useI18n();
  const { dino, is_tamed: caught } = assignment;
  const names = { dino: dino.name, player: playerName };
  const title = t(caught ? "play.caught" : "play.pending");
  const art = (
    <>
      <Picture dino={dino} />
      <DinoName name={dino.name} />
    </>
  );

  return (
    <li className={caught ? "caught" : "missing"} title={title}>
      {canPlay ? (
        <button
          type="button"
          className="tameButton"
          aria-pressed={caught}
          aria-label={t("play.dinoOf", names)}
          disabled={busy}
          onClick={() => onTame(assignment)}
        >
          {art}
        </button>
      ) : (
        art
      )}
      {editing && !caught ? (
        <button
          type="button"
          className="dropDino"
          title={t("play.dropDino")}
          aria-label={t("play.dropDinoOf", names)}
          disabled={busy}
          onClick={() => onDrop(assignment)}
        >
          <ExpeditionIcon name="close" />
        </button>
      ) : (
        <small>
          {caught ? <ExpeditionIcon name="check" /> : null}
          <span>{title}</span>
        </small>
      )}
    </li>
  );
}

export default function Squad({
  participants,
  assignments,
  editing = false,
  filter = "all",
  canPlay = false,
  busyAssignmentIds = new Set(),
  onTame,
  onDrop,
  renderTools,
}) {
  const { t } = useI18n();
  const unassigned = assignments.filter((assignment) => !assignment.player_id);
  const groups = [
    ...participants.map((participant) => ({
      participant,
      name: participant.player.name,
      owned: assignmentsOf(assignments, participant.id),
    })),
    ...(unassigned.length
      ? [{ participant: null, name: t("play.unassigned"), owned: unassigned }]
      : []),
  ];

  function renderBlank(owned, banner) {
    if (!owned.length) {
      return <LoadoutBlank title={t("play.noDinos")} dinos={banner ? [banner.dino] : []} />;
    }

    const caught = filter === "pending";
    return (
      <LoadoutBlank
        title={t(caught ? "play.allTamed" : "play.noTames")}
        dinos={owned.map(({ dino }) => dino)}
        caught={caught}
      />
    );
  }

  return (
    <div className={`squad size${groups.length}${editing ? " preparing" : ""}`}>
      {groups.map(({ participant, name, owned }) => {
        const { tamed, total } = progressOf(owned);
        const shown =
          editing || filter === "all"
            ? owned
            : owned.filter((assignment) => assignment.is_tamed === (filter === "tamed"));
        const banner = participant ? bannerOf(participant.player) : null;

        return (
          <article className="survivor" key={participant?.id ?? "unassigned"}>
            <div className={banner ? `pilot ${banner.tone}` : "pilot"}>
              {banner ? (
                <>
                  <BannerArt banner={banner} className="companion" />
                  <Avatar player={participant.player} />
                </>
              ) : null}
              <div>
                <h2>{name}</h2>
                {editing ? (
                  <small>
                    {t(total === 1 ? "play.teamSummaryOne" : "play.teamSummaryMany", {
                      count: total,
                      tamed,
                    })}
                  </small>
                ) : participant ? (
                  <small>
                    <ExpeditionIcon name="pin" />{" "}
                    {participant.spawn_zone
                      ? participant.spawn_zone.name
                      : t("play.noZone")}
                  </small>
                ) : null}
              </div>
            </div>
            <div className="loadout">
              {editing ? (
                participant && renderTools?.(participant)
              ) : (
                <div className="personalMeter">
                  <b>
                    {tamed}/{total}
                  </b>
                  <Meter value={tamed} max={total} />
                </div>
              )}
              {shown.length ? (
                <ul className="tames objectives">
                  {shown.map((assignment) => (
                    <ObjectiveTile
                      key={assignment.id}
                      assignment={assignment}
                      playerName={name}
                      editing={editing}
                      canPlay={canPlay}
                      busy={busyAssignmentIds.has(assignment.id)}
                      onTame={onTame}
                      onDrop={onDrop}
                    />
                  ))}
                </ul>
              ) : (
                renderBlank(owned, banner)
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
