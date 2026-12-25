export const EVOLVED = "ark_survival_evolved";
export const ASCENDED = "ark_survival_ascended";
export const GAMES = [EVOLVED, ASCENDED];
export const DIFFICULTIES = ["Recommended", "Easiest", "Easy", "Medium", "Hard", "Very Hard"];
export const STATUSES = ["draft", "active", "completed", "cancelled"];
export const EVENT_TYPES = [
  "life_decreased",
  "life_increased",
  "dino_tamed",
  "dino_untamed",
  "challenge_started",
  "challenge_completed",
  "challenge_cancelled",
];
export const MAX_PLAYERS = 4;
export const MAX_DINOS_PER_PLAYER = 20;

export function isDinoInGame(challengeGame, dinoGame) {
  return dinoGame === EVOLVED || challengeGame === ASCENDED;
}
