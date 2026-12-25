import { WINDOW_ID } from "../../utils/windowId.js";

let openedCount = 0;

export const NOT_WATCHING = { shown: null, ignoredIds: [] };

export function createRouletteId() {
  openedCount += 1;
  return `${WINDOW_ID}-${openedCount}`;
}

export function isOwnRoulette(id) {
  return id.startsWith(`${WINDOW_ID}-`);
}

function ignore({ shown, ignoredIds }, id) {
  return {
    shown: shown?.id === id ? null : shown,
    ignoredIds: ignoredIds.includes(id) ? ignoredIds : [...ignoredIds, id],
  };
}

function follow(state, { type, roulette, isBusy }) {
  const { shown, ignoredIds } = state;
  const isShown = shown?.id === roulette.id;

  if (ignoredIds.includes(roulette.id) || (!shown && isBusy)) {
    return state;
  }
  if (type === "roulette_opened") {
    return { shown: isShown ? shown : { ...roulette, spin: null }, ignoredIds };
  }
  const { result: item, pool } = roulette;
  const again = isShown && Boolean(shown.spin);
  return { shown: { ...roulette, spin: { item, pool, again } }, ignoredIds };
}

export function watchRoulette(state, action) {
  switch (action.type) {
    case "roulette_opened":
    case "roulette_spun":
      return follow(state, action);
    case "roulette_closed":
      return ignore(state, action.roulette.id);
    case "reconnected":
      return { ...state, shown: null };
    case "dismissed":
      return state.shown ? ignore(state, state.shown.id) : state;
    default:
      return state;
  }
}
