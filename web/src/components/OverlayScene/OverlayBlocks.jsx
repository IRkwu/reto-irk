import { useState } from "react";
import { useI18n } from "../../i18n";
import { pageOf, participantOf, pendingOf } from "../../utils/overlayFeed.js";
import { listClassName, showsBar } from "../../utils/overlayLayout.js";
import ExpeditionIcon from "../Expedition/ExpeditionIcon.jsx";
import OverlayAlert from "./OverlayAlert.jsx";
import { OverlayHeart } from "./OverlayInk.jsx";
import { OverlayDino, OverlayFace } from "./OverlayPictures.jsx";

const MAX_LARGE_MARKS = 20;
const MAX_MARKS_PER_ROW = 40;

function Gauge({ value, total, ofLives = false }) {
  const isDense = total > MAX_LARGE_MARKS;
  const className = ["ov-bar", isDense && "ov-dense", ofLives && "ov-of-lives"].filter(Boolean).join(" ");

  return (
    <div className={className} style={{ "--ov-rows": Math.ceil(total / MAX_MARKS_PER_ROW) }}>
      {Array.from({ length: total }, (_, index) => (
        <i key={index} className={index < value ? "ov-on" : ""} />
      ))}
    </div>
  );
}

function TitleBlock({ own, layout, overlay, playerId }) {
  const zoneName = (participantOf(overlay, playerId)?.spawn_zone ?? overlay.spawn_zone)?.name;
  const place = [own.map && overlay.map?.name, own.zone && zoneName].filter(Boolean).join(" · ");

  return (
    <div className="ov-plate">
      {own.image && layout.style !== "original" ? <figure /> : null}
      <div className="ov-words">
        <b>{overlay.challenge_name}</b>
        {place ? (
          <span>
            <ExpeditionIcon name="maps" />
            {place}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function LivesBlock({ own, layout, overlay, lives }) {
  const { t } = useI18n();
  const current = lives ?? overlay.current_lives;
  const initial = overlay.initial_lives;
  const total = Math.max(initial, current);
  const warning = own.warning && current <= own.warning ? "ov-warning" : "";

  if (own.form === "hearts") {
    return (
      <div className={`ov-plate ov-hearts ${warning}`}>
        {Array.from({ length: own.initial ? total : current }, (_, index) => (
          <i key={index} className={index < current ? "ov-on" : ""}>
            <OverlayHeart style={layout.style} isFull={index < current} />
          </i>
        ))}
      </div>
    );
  }
  return (
    <div className={`ov-plate ${warning} ${own.form === "bar" ? "ov-with-bar" : ""}`}>
      <p>
        <OverlayHeart style={layout.style} />
        <bdi>
          <em>{t("overlay.hp")}</em>
          <b>{current}</b>
          {own.initial ? <small>/ {initial}</small> : null}
        </bdi>
      </p>
      {own.form === "bar" ? <Gauge value={current} total={total} ofLives /> : null}
    </div>
  );
}

function TamesBlock({ own, layout, overlay }) {
  const { t } = useI18n();
  const done = overlay.completed_dinos_count;
  const total = overlay.total_dinos_count;
  const part = total ? done / total : 0;
  const latest = overlay.last_tamed_dino;
  const figures = {
    done: [
      "overlay.tamed",
      <>
        {done}
        <small>/ {total}</small>
      </>,
      "overlay.dinos",
    ],
    left: ["overlay.remaining", total - done, "overlay.toTame"],
    percent: ["overlay.tamed", `${Math.round(part * 100)} %`, "overlay.tamedPart"],
  };
  const [before, number, after] = figures[own.figure];

  return (
    <div className="ov-plate">
      <p>
        <ExpeditionIcon name="dinos" filled={layout.style === "hud"} />
        <bdi>
          <span>{t(before)}</span>
          <b>{number}</b>
          <em>{t(after)}</em>
        </bdi>
      </p>
      {showsBar(layout) ? <Gauge value={done} total={total} /> : null}
      {own.last && latest ? (
        <div className="ov-latest">
          <OverlayDino style={layout.style} name={latest.dino_name} imageUrl={latest.dino_image_url} />
          <span>
            {t("overlay.latest")} <strong>{latest.dino_name}</strong>
          </span>
        </div>
      ) : null}
    </div>
  );
}

function PlayersBlock({ own, layout, overlay }) {
  return (
    <ul className={listClassName("players", layout)}>
      {overlay.players.map((player) => (
        <li key={player.challenge_player_id} className="ov-plate">
          {own.show !== "name" ? (
            <OverlayFace playerId={player.id_player} name={player.player_name} iconUrl={player.player_icon_url} />
          ) : null}
          {own.show !== "photo" ? <span className="ov-name">{player.player_name}</span> : null}
          {own.count ? <b className="ov-count">{player.tamed_count}</b> : null}
        </li>
      ))}
    </ul>
  );
}

function PendingBlock({ own, layout, overlay, playerId, turn }) {
  const { t } = useI18n();
  const [firstTurn] = useState(turn);
  const dinos = pendingOf(overlay, own, playerId);
  const names = dinos.map((dino) => dino.dino_name).join("\n");
  const rotates = dinos.length > own.amount;
  const showsOwner = own.show !== "photo" && (own.owner === "all" || !participantOf(overlay, playerId));

  return (
    <div key={rotates ? turn : "still"} className={rotates && turn !== firstTurn ? "ov-stack ov-turning" : "ov-stack"}>
      {own.count || !dinos.length ? (
        <p className="ov-plate ov-cap">
          <span className="ov-name">{t(dinos.length ? "overlay.pending" : "overlay.allTamed")}</span>
          <b className="ov-count">{dinos.length || <ExpeditionIcon name="check" size={24} />}</b>
        </p>
      ) : null}
      {dinos.length ? (
        <ul className={listClassName("pending", layout)}>
          {pageOf(dinos, own.amount, turn).map((dino) => {
            const owner = overlay.players.find((player) => player.challenge_player_id === dino.challenge_player_id);
            return (
              <li key={dino.assignment_id} className="ov-plate">
                {own.show !== "name" ? (
                  <span className="ov-face ov-portrait">
                    <OverlayDino style={layout.style} name={dino.dino_name} imageUrl={dino.dino_image_url} />
                  </span>
                ) : null}
                {own.show !== "photo" ? (
                  <span className="ov-name" data-names={names}>
                    {dino.dino_name}
                  </span>
                ) : null}
                {showsOwner && owner ? (
                  <span className="ov-owner">
                    <OverlayFace playerId={owner.id_player} name={owner.player_name} iconUrl={owner.player_icon_url} />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function AlertsBlock({ own, layout, overlay, alerts }) {
  const ordered = own.newest === "last" ? [...alerts].reverse() : alerts;

  return ordered.map((alert) => (
    <OverlayAlert key={alert.key} alert={alert} style={layout.style} showsLives={own.lives} overlay={overlay} />
  ));
}

const CONTENT = {
  title: TitleBlock,
  lives: LivesBlock,
  tames: TamesBlock,
  players: PlayersBlock,
  pending: PendingBlock,
  alerts: AlertsBlock,
};

export default function OverlayBlock({ id, layout, ...content }) {
  const Content = CONTENT[id];
  return <Content own={layout.blocks[id]} layout={layout} {...content} />;
}
