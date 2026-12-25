import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n";
import { labelSide, nearestSpot, zoomTransform } from "../../utils/spawnSpots.js";
import Avatar from "./Avatar.jsx";
import MapPicture from "./MapPicture.jsx";

const NOBODY = new Map();
const ZOOM = 1.7;
const EDGE = 1.2;

const positionOf = ([x, y]) => ({ left: `${x}%`, top: `${y}%` });
const insideMap = (value) =>
  Math.round(Math.max(EDGE, Math.min(100 - EDGE, value)) * 10) / 10;

function SpotLabel({ at, text }) {
  const labelRef = useRef(null);
  const [x, y] = at;

  useEffect(() => {
    const label = labelRef.current;
    const half = (label.offsetWidth / label.parentElement.offsetWidth) * 50 + 1;
    label.dataset.side = labelSide(x, half);
  }, [x, text]);

  return (
    <span ref={labelRef} className={y < 16 ? "markName below" : "markName"} style={positionOf(at)}>
      {text}
    </span>
  );
}

export default function SpawnMap({
  map,
  spots,
  owners = NOBODY,
  selectedId = null,
  hintId = null,
  hop = null,
  focused = false,
  reach = 9,
  draft = null,
  onHint,
  onPick,
  onPlace,
}) {
  const { t } = useI18n();
  const groundRef = useRef(null);
  const placed = spots.filter((spot) => spot.at);
  const spotById = (id) => placed.find((spot) => spot.id === id);
  const tagged = draft || hop ? null : spotById(hintId ?? selectedId);
  const target = focused ? spotById(selectedId) : null;
  const from = spotById(hop?.previousId);
  const to = spotById(hop?.id);
  const owner = tagged && owners.get(tagged.id);
  const canPick = Boolean(onPick && spotById(hintId) && !owners.has(hintId));

  function stateOf(id) {
    if (id === hop?.id) {
      return "hop";
    }
    if (id === selectedId) {
      return "lit";
    }
    return id === hintId ? "near" : "";
  }

  function pointAt(event) {
    const box = groundRef.current.getBoundingClientRect();
    return [
      ((event.clientX - box.left) / box.width) * 100,
      ((event.clientY - box.top) / box.height) * 100,
    ];
  }

  function hint(event) {
    if (event.pointerType !== "touch" && !draft) {
      onHint?.(nearestSpot(placed, pointAt(event), reach)?.id ?? null);
    }
  }

  function choose(event) {
    if (draft) {
      onPlace(pointAt(event).map(insideMap));
    } else {
      onPick?.(nearestSpot(placed, pointAt(event), reach)?.id ?? null);
    }
  }

  return (
    <figure
      className={`spawnMap ${draft ? "placing" : ""} ${canPick ? "canPick" : ""}`}
      aria-hidden="true"
      onPointerMove={hint}
      onPointerLeave={() => onHint?.(null)}
      onClick={choose}
    >
      <div
        ref={groundRef}
        className="groundMap"
        style={target ? { "--zoom": ZOOM, transform: zoomTransform(target.at, ZOOM) } : undefined}
      >
        <MapPicture map={map} />
        <svg viewBox="0 0 100 100">
          {placed.map((spot) => (
            <g key={spot.id} className={draft ? "" : stateOf(spot.id)}>
              {spot.cloud.map(([x, y], index) => (
                <circle key={index} cx={x} cy={y} />
              ))}
            </g>
          ))}
          {from && to ? <path className="hopLine" d={`M${from.at}L${to.at}`} /> : null}
        </svg>
        {placed.map((spot) => {
          const taken = owners.get(spot.id);
          const moving = draft && draft.hiddenId === spot.id;
          return (
            <span
              key={spot.id}
              className={`mark ${taken ? "busy" : ""} ${moving ? "moving" : ""} ${draft ? "" : stateOf(spot.id)}`}
              data-level={spot.level}
              style={positionOf(spot.at)}
            >
              {taken ? <Avatar player={taken} /> : null}
            </span>
          );
        })}
        {draft?.point ? (
          <span className="mark lit draftPoint" style={positionOf(draft.point)} />
        ) : null}
        {tagged ? (
          <SpotLabel
            at={tagged.at}
            text={
              owner ? t("zones.takenBy", { zone: tagged.name, name: owner.name }) : tagged.name
            }
          />
        ) : null}
      </div>
    </figure>
  );
}
