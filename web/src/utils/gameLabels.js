export const GAME_LABELS = {
  ark_survival_evolved: "Evolved",
  ark_survival_ascended: "Ascended",
};

export const GAME_FULL_LABELS = {
  ark_survival_evolved: "Ark Survival Evolved",
  ark_survival_ascended: "Ark Survival Ascended",
};

export const WIDEST_GAME = "ark_survival_ascended";

export function gameFilterFrom(stored) {
  return Object.hasOwn(GAME_LABELS, stored) ? stored : WIDEST_GAME;
}

export function getGameLabel(gameId, fallback = "Juego") {
  return GAME_LABELS[gameId] || fallback;
}
