import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n";
import { groupByLevel } from "../../utils/spawnSpots.js";
import Avatar from "./Avatar.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import LevelMark from "./LevelMark.jsx";

const NOBODY = new Map();

function revealInside(list, item) {
  const box = list.getBoundingClientRect();
  const row = item.getBoundingClientRect();

  if (row.top < box.top) {
    list.scrollTop += row.top - box.top;
  } else if (row.bottom > box.bottom) {
    list.scrollTop += row.bottom - box.bottom;
  }
}

export default function SpotList({
  spots,
  owners = NOBODY,
  selectedId = null,
  hintId = null,
  hopId = null,
  still = false,
  className = "",
  onHint,
  onPick,
}) {
  const { t } = useI18n();
  const listRef = useRef(null);
  const groups = groupByLevel(spots);

  useEffect(() => {
    const chosen = listRef.current.querySelector('[aria-pressed="true"]');
    if (chosen) {
      revealInside(listRef.current, chosen);
    }
  }, [selectedId]);

  function labelOf(spot, owner) {
    const name = owner ? t("zones.takenBy", { zone: spot.name, name: owner.name }) : spot.name;
    return spot.level ? `${name}, ${t(`zones.levels.${spot.level}`)}` : name;
  }

  function stateOf(id) {
    if (id === hopId) {
      return "hop";
    }
    return id === hintId ? "near" : "";
  }

  function renderSpot(spot) {
    const owner = owners.get(spot.id);

    return (
      <button
        key={spot.id}
        type="button"
        className={`spot ${owner ? "taken" : ""} ${stateOf(spot.id)}`}
        data-spot={spot.id}
        aria-label={labelOf(spot, owner)}
        aria-pressed={spot.id === selectedId}
        disabled={Boolean(owner)}
        tabIndex={still ? -1 : undefined}
        onPointerEnter={(event) => event.pointerType !== "touch" && onHint?.(spot.id)}
        onPointerLeave={() => onHint?.(null)}
        onFocus={() => onHint?.(spot.id)}
        onBlur={() => onHint?.(null)}
        onClick={() => onPick?.(spot.id)}
      >
        <b>{spot.name}</b>
        {owner ? <Avatar player={owner} /> : <ExpeditionIcon name="check" />}
      </button>
    );
  }

  return (
    <div
      ref={listRef}
      className={`spotList ${className}`.trim()}
      aria-hidden={still ? "true" : undefined}
    >
      {groups.map((group) => (
        <section key={group.level || "none"}>
          {groups.length > 1 ? (
            <h3>
              <LevelMark level={group.level} />
            </h3>
          ) : null}
          <div>{group.spots.map(renderSpot)}</div>
        </section>
      ))}
    </div>
  );
}
